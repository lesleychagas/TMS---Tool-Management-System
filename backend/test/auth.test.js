import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { MemoryRepository } from '../src/repositories/memory.js';
import { MysqlRepository } from '../src/repositories/mysql.js';
import { hashPassword } from '../src/auth.js';
import { seedUsers, password } from './fixtures.js';

async function setup(t, authOptions) {
  const repository = new MemoryRepository(); await seedUsers(repository);
  const server = createApp(repository, authOptions); server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  async function request(path, method = 'GET', body, session, extra = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, {
      method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(session ? { Cookie: session.cookie, 'X-CSRF-Token': session.csrf } : {}), ...extra },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, headers: response.headers, body: await response.json() };
  }
  async function login(username = 'testadmin', session) {
    const result = await request('/auth/login', 'POST', { username, password }, session);
    assert.equal(result.status, 200);
    return { cookie: result.headers.get('set-cookie').split(';')[0], csrf: result.body.data.csrf, result };
  }
  return { repository, request, login };
}
const drawer = { id: 1, name: 'Teste seguro', channel: 1, status: 'available' };

test('login: sem sessão não lê/escreve; cookie HttpOnly, sem senha/hash nas respostas', async t => {
  const { request, login } = await setup(t);
  for (const path of ['/drawers', '/items', '/auth/me', '/audit']) assert.equal((await request(path)).status, 401);
  assert.equal((await request('/drawers', 'POST', drawer)).status, 401);
  const session = await login();
  assert.match(session.result.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Path=\/api\/v1/);
  assert.equal(JSON.stringify(session.result.body).includes(password), false);
  assert.deepEqual(Object.keys(session.result.body.data.user).sort(), ['id', 'role', 'username']);
  assert.equal((await request('/auth/me', 'GET', undefined, session)).body.data.user.role, 'admin');
  assert.equal((await request('/drawers', 'GET', undefined, session)).status, 200);
});
test('credenciais incorretas e usuário inexistente retornam erro genérico; limite de tentativas', async t => {
  let now = 100000;
  const { request, repository } = await setup(t, { now: () => now });
  const a = await request('/auth/login', 'POST', { username: 'testadmin', password: 'incorrect' });
  const b = await request('/auth/login', 'POST', { username: 'unknown', password: 'incorrect' });
  assert.equal(a.status, 401); assert.deepEqual(a.body, b.body);
  for (let i = 0; i < 8; i++) await request('/auth/login', 'POST', { username: 'unknown', password: 'incorrect' });
  assert.equal((await request('/auth/login', 'POST', { username: 'testadmin', password })).status, 429);
  assert.equal((await repository.listAudit()).length, 10);
  now += 60001;
  assert.equal((await request('/auth/login', 'POST', { username: 'testadmin', password })).status, 200);
});
test('CSRF obrigatório para escritas e logout; consulta não consegue alterar nem ver auditoria', async t => {
  const { request, login, repository } = await setup(t);
  const admin = await login();
  assert.equal((await request('/drawers', 'POST', drawer, admin, { 'X-CSRF-Token': '' })).status, 403);
  assert.equal((await request('/auth/logout', 'POST', {}, admin, { 'X-CSRF-Token': 'forged' })).status, 403);
  const viewer = await login('testviewer');
  assert.equal((await request('/drawers', 'GET', undefined, viewer)).status, 200);
  assert.equal((await request('/drawers', 'POST', drawer, viewer)).status, 403);
  assert.equal((await request('/audit', 'GET', undefined, viewer)).status, 403);
  assert.deepEqual(await repository.listDrawers(), []);
  assert.ok((await repository.listAudit()).some(e => e.action === 'access.denied'));
});
test('sessões: rotação no login, logout e expiração invalidam cookies anteriores', async t => {
  let now = 1000;
  const { request, login } = await setup(t, { now: () => now, ttl: 1000 });
  const first = await login(); const second = await login('testadmin', first);
  assert.notEqual(first.cookie, second.cookie);
  assert.equal((await request('/auth/me', 'GET', undefined, first)).status, 401);
  const logout = await request('/auth/logout', 'POST', {}, second);
  assert.equal(logout.status, 200); assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await request('/auth/me', 'GET', undefined, second)).status, 401);
  const third = await login(); now += 1001;
  assert.equal((await request('/auth/me', 'GET', undefined, third)).status, 401);
});
test('cadastro e evento auditável são atômicos; falha de auditoria desfaz escrita', async t => {
  const { request, login, repository } = await setup(t); const session = await login();
  assert.equal((await request('/drawers', 'POST', drawer, session)).status, 201);
  const events = (await request('/audit', 'GET', undefined, session)).body.data;
  assert.ok(events.some(e => e.action === 'drawer.create' && e.actor === 'testadmin' && e.resourceId === 1));
  assert.equal(events.some(e => JSON.stringify(e).includes(password)), false);
  repository.audit = async () => { throw new Error('SQL password=secret'); };
  const failed = await request('/drawers/1', 'PUT', { ...drawer, name: 'Não gravar' }, session);
  assert.equal(failed.status, 503); assert.equal(JSON.stringify(failed.body).includes('secret'), false);
  assert.equal((await repository.getDrawer(1)).name, drawer.name);
  assert.equal((await request('/auth/login', 'POST', { username: 'testadmin', password })).status, 503);
});
test('hash de senha usa salt exclusivo e rejeita senhas fora do limite', async () => {
  const a = await hashPassword(password), b = await hashPassword(password);
  assert.notEqual(a, b); assert.match(a, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  await assert.rejects(hashPassword('short')); await assert.rejects(hashPassword('x'.repeat(129)));
});
test('usuário desativado perde acesso; papel e senha não podem ser injetados no login', async t => {
  const { request, login, repository } = await setup(t); const session = await login();
  assert.equal((await request('/auth/login', 'POST', { username: 'testviewer', password, role: 'admin' })).status, 422);
  const getUser = repository.getUser.bind(repository);
  repository.getUser = async id => ({ ...await getUser(id), active: false });
  assert.equal((await request('/drawers', 'GET', undefined, session)).status, 401);
  repository.getUser = getUser;
  assert.equal((await request('/auth/me', 'GET', undefined, session)).status, 401);
});
test('auditoria de item e edição preserva ator e identifica recurso', async t => {
  const { request, login } = await setup(t); const session = await login();
  await request('/drawers', 'POST', drawer, session);
  await request('/drawers/1', 'PUT', { ...drawer, status: 'maintenance' }, session);
  await request('/items', 'POST', { code: 'AUTH-01', name: 'Item', category: 'Teste', drawerId: 1, quantity: 2 }, session);
  const events = (await request('/audit', 'GET', undefined, session)).body.data;
  assert.ok(events.some(e => e.action === 'drawer.update' && e.resourceId === 1 && e.actor === 'testadmin'));
  assert.ok(events.some(e => e.action === 'item.create' && e.resourceId === 1 && e.actor === 'testadmin'));
});
test('MySQL: evento e cadastro na mesma conexão; rollback e release quando audit falha', async () => {
  const calls = [];
  const connection = { beginTransaction: async () => calls.push('begin'), commit: async () => calls.push('commit'), rollback: async () => calls.push('rollback'), release: () => calls.push('release'), execute: async (sql, params) => { calls.push({ sql, params }); if (sql.startsWith('INSERT INTO audit_events')) throw new Error('audit unavailable'); return [{ insertId: 1 }]; } };
  const repository = new MysqlRepository({ getConnection: async () => connection });
  await assert.rejects(repository.withAudit(1, 'drawer.create', 'drawers', tx => tx.saveDrawer(drawer, true)));
  assert.equal(calls[0], 'begin'); assert.deepEqual(calls.slice(-2), ['rollback', 'release']); assert.equal(calls.includes('commit'), false);
  assert.match(calls[1].sql, /^INSERT INTO drawers/); assert.match(calls[2].sql, /^INSERT INTO audit_events/);
  assert.deepEqual(calls[2].params, [1, 'drawer.create', 'drawers', 1]);
});
