import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { MemoryRepository } from '../src/repositories/memory.js';
import { MysqlRepository } from '../src/repositories/mysql.js';
import { seedUsers, password } from './fixtures.js';

async function setup(t) {
  const repository = new MemoryRepository(); await seedUsers(repository);
  await repository.addUser('otheradmin', (await repository.findUser('testadmin')).passwordHash, 'admin');
  await repository.saveDrawer({ id: 1, name: 'Gaveta teste', channel: 1, status: 'available' }, true);
  await repository.createItem({ code: 'LOAN-01', name: 'Ferramenta', category: 'Teste', drawerId: 1, quantity: 4 });
  const server = createApp(repository); server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  async function request(path, method = 'GET', body, session, extra = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, { method,
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(session ? { Cookie: session.cookie, 'X-CSRF-Token': session.csrf } : {}), ...extra },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  }
  async function login(username = 'testadmin') {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    assert.equal(response.status, 200); const body = await response.json();
    return { cookie: response.headers.get('set-cookie').split(';')[0], csrf: body.data.csrf };
  }
  const admin = await login();
  const withdraw = (quantity, requestId = randomUUID(), session = admin) => request('/loans', 'POST', { itemId: 1, quantity, requestId }, session);
  const giveBack = (loanId, quantity, requestId = randomUUID(), session = admin) => request(`/loans/${loanId}/returns`, 'POST', { quantity, requestId }, session);
  const inventory = async () => (await request('/inventory', 'GET', undefined, admin)).data.data[0];
  return { repository, request, login, admin, withdraw, giveBack, inventory };
}
test('empréstimo vincula usuário, mantém estoque total e suporta devolução parcial/completa', async t => {
  const { request, admin, withdraw, giveBack, inventory } = await setup(t);
  const loan = await withdraw(3); assert.equal(loan.status, 201); assert.equal(loan.data.data.userId, 1);
  assert.equal((await inventory()).availableQuantity, 1); assert.equal((await inventory()).quantity, 4);
  assert.equal((await giveBack(loan.data.data.id, 1)).status, 201);
  assert.equal((await inventory()).availableQuantity, 2);
  let loans = (await request('/loans', 'GET', undefined, admin)).data.data;
  assert.equal(loans[0].remainingQuantity, 2); assert.equal(loans[0].username, 'testadmin');
  assert.equal((await giveBack(loan.data.data.id, 2)).status, 201);
  assert.equal((await inventory()).availableQuantity, 4);
  loans = (await request('/loans', 'GET', undefined, admin)).data.data;
  assert.equal(loans[0].remainingQuantity, 0); assert.ok(loans[0].returnedAt);
  assert.equal((await request(`/loans/${loans[0].id}/returns`, 'GET', undefined, admin)).data.data.length, 2);
});
test('movimentos rejeitam dados inválidos, estoque insuficiente e devolução excessiva', async t => {
  const { request, admin, withdraw, giveBack, inventory } = await setup(t);
  for (const changes of [{ quantity: 0 }, { quantity: -1 }, { quantity: 1.1 }, { quantity: '1' }, { quantity: 1000001 }, { itemId: '1' }, { userId: 3 }, { availableQuantity: 99 }, { requestId: 'invalid' }]) {
    assert.equal((await request('/loans', 'POST', { itemId: 1, quantity: 1, requestId: randomUUID(), ...changes }, admin)).status, 422);
  }
  assert.equal((await withdraw(5)).status, 409);
  assert.equal((await request('/loans', 'POST', { itemId: 999, quantity: 1, requestId: randomUUID() }, admin)).status, 404);
  const loan = (await withdraw(2)).data.data;
  assert.equal((await giveBack(loan.id, 3)).status, 409);
  assert.equal((await giveBack(999, 1)).status, 404);
  assert.equal((await request(`/loans/${loan.id}/returns`, 'POST', { quantity: 1, requestId: randomUUID(), userId: 3 }, admin)).status, 422);
  await giveBack(loan.id, 2); assert.equal((await giveBack(loan.id, 1)).status, 409);
  assert.equal((await inventory()).availableQuantity, 4);
});
test('retiradas concorrentes nunca emprestam acima do estoque', async t => {
  const { withdraw, inventory } = await setup(t);
  const responses = await Promise.all([withdraw(3), withdraw(3)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [201, 409]);
  assert.equal((await inventory()).availableQuantity, 1);
});
test('devoluções concorrentes nunca excedem o saldo e reenvio não duplica registros/eventos', async t => {
  const { withdraw, giveBack, repository, inventory } = await setup(t);
  const requestId = randomUUID();
  const responses = await Promise.all([withdraw(3, requestId), withdraw(3, requestId)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 201]);
  const loanId = responses[0].data.data.id;
  assert.equal(responses[1].data.data.id, loanId);
  assert.equal((await withdraw(2, requestId)).status, 409);
  const returnId = randomUUID();
  const receipt = await giveBack(loanId, 2, returnId); assert.equal(receipt.status, 201);
  assert.equal((await giveBack(loanId, 2, returnId)).status, 200);
  assert.equal((await giveBack(loanId, 1, returnId)).status, 409);
  assert.equal((await inventory()).availableQuantity, 3);
  const concurrent = await Promise.all([giveBack(loanId, 1), giveBack(loanId, 1)]);
  assert.deepEqual(concurrent.map(r => r.status).sort(), [201, 409]);
  const events = await repository.listAudit();
  assert.equal(events.filter(e => e.action === 'loan.create').length, 1);
  assert.equal(events.filter(e => e.action === 'loan.return').length, 2);
});
test('acesso exige sessão/CSRF/admin; ninguém devolve empréstimo de outro responsável', async t => {
  const { request, admin, login, withdraw, giveBack } = await setup(t);
  assert.equal((await request('/loans')).status, 401); assert.equal((await request('/inventory')).status, 401);
  assert.equal((await request('/loans', 'POST', { itemId: 1, quantity: 1, requestId: randomUUID() }, admin, { 'X-CSRF-Token': '' })).status, 403);
  const viewer = await login('testviewer');
  assert.equal((await request('/loans', 'GET', undefined, viewer)).status, 200);
  assert.equal((await withdraw(1, randomUUID(), viewer)).status, 403);
  const loan = (await withdraw(2)).data.data;
  const other = await login('otheradmin');
  assert.equal((await giveBack(loan.id, 1, randomUUID(), other)).status, 403);
  assert.equal((await request('/inventory', 'POST', {}, admin)).status, 405);
});
test('manutenção bloqueia retirada, mas permite receber devoluções', async t => {
  const { withdraw, giveBack, repository } = await setup(t);
  const loan = (await withdraw(2)).data.data;
  await repository.saveDrawer({ id: 1, name: 'Gaveta teste', channel: 1, status: 'maintenance' }, false);
  assert.equal((await withdraw(1)).status, 409);
  assert.equal((await giveBack(loan.id, 2)).status, 201);
});
test('falha de auditoria reverte retirada e devolução sem perder saldo', async t => {
  const { repository, withdraw, giveBack, inventory, admin, request } = await setup(t);
  const audit = repository.audit.bind(repository);
  repository.audit = async () => { throw new Error('secret SQL'); };
  const failed = await withdraw(2); assert.equal(failed.status, 503); assert.equal(JSON.stringify(failed).includes('secret'), false);
  assert.equal((await inventory()).availableQuantity, 4);
  assert.equal((await request('/loans', 'GET', undefined, admin)).data.data.length, 0);
  repository.audit = audit; const loan = (await withdraw(2)).data.data;
  repository.audit = async () => { throw new Error('secret SQL'); };
  assert.equal((await giveBack(loan.id, 1)).status, 503);
  assert.equal((await inventory()).availableQuantity, 2);
  assert.equal((await repository.listReturns(loan.id)).length, 0);
});
test('sem migração, cadastros continuam disponíveis e movimentos informam indisponibilidade', async t => {
  const { repository, request, admin } = await setup(t); repository.movementsReady = async () => false;
  assert.equal((await request('/health')).data.data.movementsReady, false);
  assert.equal((await request('/items', 'GET', undefined, admin)).status, 200);
  assert.equal((await request('/loans', 'GET', undefined, admin)).status, 503);
});
test('MySQL: item bloqueado antes do saldo, escrita e auditoria na mesma transação', async () => {
  const calls = [], input = { itemId: 1, quantity: 2, requestId: randomUUID() };
  const connection = {
    query: async sql => calls.push(sql), beginTransaction: async () => calls.push('begin'), commit: async () => calls.push('commit'), rollback: async () => calls.push('rollback'), release: () => calls.push('release'),
    execute: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('FROM users')) return [[{ id: 1, role: 'admin', active: 1 }]];
      if (sql.includes('FROM items WHERE')) return [[{ id: 1, drawerId: 1, quantity: 4 }]];
      if (sql.includes('request_id = ?')) return [[]];
      if (sql.includes('FROM drawers')) return [[{ status: 'available' }]];
      if (sql.startsWith('SELECT quantity')) return [[{ quantity: 3, returnedQuantity: 1 }]];
      if (sql.startsWith('INSERT INTO loans')) return [{ insertId: 7 }];
      if (sql.includes('FROM loans WHERE id')) return [[{ id: 7, ...input, userId: 1 }]];
      if (sql.startsWith('INSERT INTO audit_events')) throw new Error('audit failed');
      throw new Error('Unexpected query');
    }
  };
  const repository = new MysqlRepository({ getConnection: async () => connection });
  await assert.rejects(repository.withAudit(1, 'loan.create', 'loans', tx => tx.createLoan(input, 1)));
  assert.match(calls[0], /READ COMMITTED/); assert.equal(calls[1], 'begin');
  assert.match(calls[2].sql, /FROM users.*FOR SHARE/);
  assert.match(calls[3].sql, /FROM items.*FOR UPDATE/);
  assert.deepEqual(calls.slice(-2), ['rollback', 'release']); assert.equal(calls.includes('commit'), false);
  const insert = calls.find(c => c.sql?.startsWith('INSERT INTO loans')); assert.deepEqual(insert.params, [1, 1, 2, input.requestId]);
});
