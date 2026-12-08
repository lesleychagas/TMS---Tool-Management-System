import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { MemoryRepository } from '../src/repositories/memory.js';
import { publicError } from '../src/errors.js';
import { seedUsers, password } from './fixtures.js';

async function api(t, repository = new MemoryRepository()) {
  await seedUsers(repository);
  const server = createApp(repository);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeIdleConnections();
  }));
  let cookie = '', csrf = '';
  async function request(path, method = 'GET', body, headers = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, {
      method,
      headers: { Cookie: cookie, 'X-CSRF-Token': csrf, ...(body === undefined ? headers : { 'Content-Type': 'application/json', ...headers }) },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
    });
    return { status: response.status, headers: response.headers, body: await response.json() };
  }
  const login = await request('/auth/login', 'POST', { username: 'testadmin', password });
  cookie = login.headers.get('set-cookie').split(';')[0]; csrf = login.body.data.csrf;
  return request;
}

const drawer = { id: 1, name: 'Medição', channel: 1, status: 'available' };
const item = { code: 'fer-001', name: 'Paquímetro', category: 'Medição', drawerId: 1, quantity: 4 };

test('saúde informa memória explícita e ausência de hardware/autenticação', async t => {
  const request = await api(t);
  const result = await request('/health');
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.data, { status: 'ok', storage: 'memory', hardwareConnected: false, authenticationImplemented: true, movementsReady: true });
  assert.equal(result.headers.get('cache-control'), 'no-store');
});

test('gaveta: cadastro, consulta e edição preservam o identificador', async t => {
  const request = await api(t);
  const created = await request('/drawers', 'POST', drawer);
  assert.equal(created.status, 201);
  assert.equal(created.headers.get('location'), '/api/v1/drawers/1');
  assert.deepEqual((await request('/drawers/1')).body.data, drawer);
  assert.equal((await request('/drawers/1', 'PUT', { ...drawer, status: 'maintenance' })).status, 200);
  assert.equal((await request('/drawers')).body.data[0].status, 'maintenance');
  assert.equal((await request('/drawers/2', 'PUT', { ...drawer, id: 2 })).status, 404);
  assert.equal((await request('/drawers/1', 'PUT', { ...drawer, id: 2 })).status, 422);
});

test('duplicidade de id/canal e alterações conflitantes não corrompem cadastros', async t => {
  const request = await api(t);
  await request('/drawers', 'POST', drawer);
  assert.equal((await request('/drawers', 'POST', drawer)).status, 409);
  assert.equal((await request('/drawers', 'POST', { ...drawer, id: 2 })).status, 409);
  await request('/drawers', 'POST', { ...drawer, id: 2, channel: 2 });
  assert.equal((await request('/drawers/2', 'PUT', { ...drawer, id: 2 })).status, 409);
  assert.equal((await request('/drawers/2')).body.data.channel, 2);
});

test('canais, nomes e campos desconhecidos são rejeitados', async t => {
  const request = await api(t);
  for (const change of [{ channel: 0 }, { channel: 65 }, { channel: 1.2 }, { channel: '1' }, { id: 65 }, { name: '  ' }, { name: 'a'.repeat(71) }, { status: 'in_use' }, { sensorState: 'locked' }]) {
    assert.equal((await request('/drawers', 'POST', { ...drawer, ...change })).status, 422);
  }
  for (const value of [null, [], 1, true]) assert.equal((await request('/drawers', 'POST', value)).status, 422);
  assert.deepEqual((await request('/drawers')).body.data, []);
});

test('requisições concorrentes não podem ocupar o mesmo canal', async t => {
  const request = await api(t);
  const results = await Promise.all([
    request('/drawers', 'POST', drawer),
    request('/drawers', 'POST', { ...drawer, id: 2 })
  ]);
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
});

test('item exige gaveta existente e normaliza código único', async t => {
  const request = await api(t);
  assert.equal((await request('/items', 'POST', item)).status, 422);
  await request('/drawers', 'POST', drawer);
  const created = await request('/items', 'POST', item);
  assert.equal(created.status, 201);
  assert.equal(created.body.data.code, 'FER-001');
  assert.equal((await request('/items', 'POST', { ...item, code: 'FER-001' })).status, 409);
  assert.equal((await request('/items/1')).body.data.quantity, 4);
  assert.equal((await request('/items')).body.data.length, 1);
});

test('quantidades inválidas, código inválido e escrita de disponibilidade são rejeitados', async t => {
  const request = await api(t);
  await request('/drawers', 'POST', drawer);
  for (const change of [{ quantity: -1 }, { quantity: 1.5 }, { quantity: 1000001 }, { quantity: '4' }, { code: "'; DROP TABLE items;--" }, { available: 3 }]) {
    assert.equal((await request('/items', 'POST', { ...item, ...change })).status, 422);
  }
  assert.equal((await request('/items', 'POST', { ...item, quantity: 0 })).status, 201);
});

test('JSON inválido, corpo grande e tipo de conteúdo incorreto retornam erros claros', async t => {
  const request = await api(t);
  assert.equal((await request('/drawers', 'POST', '{')).status, 400);
  assert.equal((await request('/drawers', 'POST', drawer, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await request('/drawers', 'POST', JSON.stringify({ name: 'x'.repeat(20000) }))).status, 413);
});

test('rotas físicas inexistem, métodos e origens web não autorizados são bloqueados', async t => {
  const request = await api(t);
  assert.equal((await request('/drawers/1/unlock', 'POST', {})).status, 404);
  assert.equal((await request('/drawers/1', 'DELETE')).status, 405);
  assert.equal((await request('/items/1', 'PUT', item)).status, 405);
  assert.equal((await request('/drawers', 'POST', drawer, { Origin: 'https://example.com' })).status, 403);
  assert.equal((await request('/drawers?q=x')).status, 400);
  assert.equal((await request('/drawers/65')).status, 404);
});

test('falhas de armazenamento não expõem credenciais, consultas ou stack', async t => {
  const repository = new MemoryRepository();
  repository.listDrawers = async () => { throw new Error('password=segredo SELECT dados'); };
  const request = await api(t, repository);
  const result = await request('/drawers');
  assert.equal(result.status, 503);
  assert.equal(JSON.stringify(result.body).includes('segredo'), false);
  assert.equal(result.body.error.code, 'STORAGE_UNAVAILABLE');
});

test('erros de restrição MySQL são traduzidos sem expor mensagem SQL', () => {
  assert.equal(publicError({ code: 'ER_DUP_ENTRY', message: 'SQL com segredo' }).status, 409);
  assert.equal(publicError({ code: 'ER_NO_REFERENCED_ROW_2' }).status, 422);
});
