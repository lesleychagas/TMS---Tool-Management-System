import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { MemoryRepository } from '../src/repositories/memory.js';
import { MysqlRepository } from '../src/repositories/mysql.js';
import { Auth } from '../src/auth.js';
import { seedUsers, password } from './fixtures.js';

async function setup(t) {
  const repository = new MemoryRepository(); await seedUsers(repository);
  await repository.addUser('otheradmin', (await repository.findUser('testadmin')).passwordHash, 'admin');
  const server = createApp(repository); server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  async function request(path, method = 'GET', body, session, extra = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1${path}`, { method,
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(session ? { Cookie: session.cookie, 'X-CSRF-Token': session.csrf } : {}), ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, headers: response.headers, body: await response.json() };
  }
  async function login(username = 'testadmin') {
    const result = await request('/auth/login', 'POST', { username, password }); assert.equal(result.status, 200);
    return { cookie: result.headers.get('set-cookie').split(';')[0], csrf: result.body.data.csrf };
  }
  const admin = await login();
  const update = async (id, role, active, session = admin) => {
    const target = await repository.getUser(id);
    return request(`/users/${id}`, 'PUT', { role, active, expectedRole: target?.role ?? 'viewer', expectedActive: Boolean(target?.active) }, session);
  };
  return { repository, request, login, admin, update };
}
test('contas: criação/listagem não expõem senha/hash e normalizam nome', async t => {
  const { request, admin, repository } = await setup(t);
  const created = await request('/users', 'POST', { username: 'Nova.Conta', password, role: 'viewer' }, admin);
  assert.equal(created.status, 201); assert.equal(created.body.data.username, 'nova.conta'); assert.equal(created.body.data.active, true);
  assert.deepEqual(Object.keys(created.body.data).sort(), ['active', 'id', 'role', 'username']);
  const listed = await request('/users', 'GET', undefined, admin);
  assert.equal(listed.body.data.length, 4); assert.equal(JSON.stringify(listed.body).includes(password), false);
  assert.equal(JSON.stringify(listed.body).includes('scrypt'), false);
  assert.match((await repository.findUser('nova.conta')).passwordHash, /^scrypt\$/);
  assert.equal((await request('/users', 'POST', { username: 'NOVA.CONTA', password, role: 'viewer' }, admin)).status, 409);
  assert.ok((await repository.listAudit()).some(e => e.action === 'user.create' && e.actor === 'testadmin'));
});
test('contas: somente admin com CSRF pode gerir, sem exclusão ou edição de username', async t => {
  const { request, admin, login } = await setup(t); const viewer = await login('testviewer');
  assert.equal((await request('/users')).status, 401);
  assert.equal((await request('/users', 'GET', undefined, viewer)).status, 403);
  assert.equal((await request('/users/1', 'PUT', { role: 'viewer', active: true }, viewer)).status, 403);
  assert.equal((await request('/users/2', 'PUT', { role: 'admin', active: true }, admin, { 'X-CSRF-Token': '' })).status, 403);
  assert.equal((await request('/users/2', 'DELETE', undefined, admin)).status, 405);
  assert.equal((await request('/users/2', 'PUT', { role: 'viewer', active: true, username: 'renamed' }, admin)).status, 422);
});
test('contas: rejeita senha curta, campos forjados, usuário inválido e active não booleano', async t => {
  const { request, admin } = await setup(t);
  for (const change of [{ password: 'short' }, { password: 'a'.repeat(129) }, { username: 'a b' }, { role: 'owner' }, { active: false }, { passwordHash: 'forged' }]) {
    assert.equal((await request('/users', 'POST', { username: 'newuser', password, role: 'viewer', ...change }, admin)).status, 422);
  }
  for (const active of [1, 'true', null]) assert.equal((await request('/users/2', 'PUT', { role: 'viewer', active }, admin)).status, 422);
  assert.equal((await request('/users/9999', 'PUT', { role: 'viewer', active: true, expectedRole: 'viewer', expectedActive: true }, admin)).status, 404);
});
test('contas: mudar perfil/desativar revoga sessões e reativar não revive cookie antigo', async t => {
  const { request, login, update, repository } = await setup(t); const viewer = await login('testviewer');
  assert.equal((await update(2, 'admin', true)).status, 200);
  assert.equal((await request('/auth/me', 'GET', undefined, viewer)).status, 401);
  const promoted = await login('testviewer');
  assert.equal((await update(2, 'admin', false)).status, 200);
  assert.equal((await request('/auth/me', 'GET', undefined, promoted)).status, 401);
  assert.equal((await request('/auth/login', 'POST', { username: 'testviewer', password })).status, 401);
  assert.equal((await update(2, 'viewer', true)).status, 200);
  assert.equal((await request('/auth/me', 'GET', undefined, promoted)).status, 401);
  const actions = (await repository.listAudit()).map(e => e.action);
  for (const action of ['user.role_changed', 'user.activated', 'user.deactivated']) assert.ok(actions.includes(action));
});
test('contas: formulário desatualizado não sobrescreve mudança feita por outra sessão', async t => {
  const { request, admin, update, repository } = await setup(t);
  await update(2, 'viewer', false);
  const stale = await request('/users/2', 'PUT', { role: 'admin', active: true, expectedRole: 'viewer', expectedActive: true }, admin);
  assert.equal(stale.status, 409); assert.equal(stale.body.error.code, 'STALE_ACCOUNT');
  assert.equal((await repository.getUser(2)).active, false);
});
test('contas: não remove o próprio admin e pedidos concorrentes preservam admin ativo', async t => {
  const { update, login, repository } = await setup(t);
  assert.equal((await update(1, 'viewer', true)).status, 409);
  assert.equal((await update(1, 'admin', false)).status, 409);
  const other = await login('otheradmin');
  const result = await Promise.all([update(3, 'viewer', true), update(1, 'viewer', true, other)]);
  assert.equal(result.filter(r => r.status === 200).length, 1);
  assert.equal(result.filter(r => [401, 403].includes(r.status)).length, 1);
  assert.equal((await repository.listUsers()).filter(u => u.role === 'admin' && u.active).length, 1);
});
test('contas: erro no segundo evento desfaz mudanças e eventos próprios, sem apagar evento alheio', async t => {
  const { repository, update } = await setup(t);
  const before = await repository.listAudit(), original = repository.audit.bind(repository);
  repository.audit = async (...args) => {
    if (args[1] === 'user.deactivated') { await original(1, 'auth.login', 'auth', null); throw new Error('secret SQL'); }
    return original(...args);
  };
  const failed = await update(3, 'viewer', false); assert.equal(failed.status, 503);
  assert.equal(JSON.stringify(failed.body).includes('secret'), false);
  assert.equal((await repository.getUser(3)).role, 'admin'); assert.equal((await repository.getUser(3)).active, true);
  const after = await repository.listAudit(); assert.equal(after.length, before.length + 1);
  assert.equal(after.some(e => e.action === 'user.role_changed'), false);
});
test('contas: erro de auditoria ao criar não deixa conta órfã; PUT sem mudança não revoga', async t => {
  const { repository, request, admin, login, update } = await setup(t);
  const viewer = await login('testviewer'); assert.equal((await update(2, 'viewer', true)).status, 200);
  assert.equal((await request('/auth/me', 'GET', undefined, viewer)).status, 200);
  repository.audit = async () => { throw new Error('audit unavailable'); };
  assert.equal((await request('/users', 'POST', { username: 'rollbackuser', password, role: 'viewer' }, admin)).status, 503);
  assert.equal(await repository.findUser('rollbackuser'), null);
});
test('contas: usuário com empréstimos deve devolver antes de perder acesso de escrita', async t => {
  const { repository, update } = await setup(t);
  await repository.saveDrawer({ id: 1, name: 'Teste', channel: 1, status: 'available' }, true);
  const item = await repository.createItem({ code: 'ACCOUNT-01', name: 'Item', category: 'Teste', drawerId: 1, quantity: 2 });
  const loan = await repository.withAudit(3, 'loan.create', 'loans', tx => tx.createLoan({ itemId: item.id, quantity: 1, requestId: 'account-test' }, 3));
  assert.equal((await update(3, 'viewer', true)).body.error.code, 'OPEN_LOANS');
  assert.equal((await update(3, 'admin', false)).body.error.code, 'OPEN_LOANS');
  await repository.withAudit(3, 'loan.return', 'returns', tx => tx.returnLoan(loan.id, { quantity: 1, requestId: 'account-return' }, 3));
  assert.equal((await update(3, 'viewer', true)).status, 200);
});
test('contas: login em andamento não emite sessão após revogação de acessos', async () => {
  const repository = new MemoryRepository(); await seedUsers(repository);
  const auth = new Auth(repository); const find = repository.findUser.bind(repository);
  let release; const gate = new Promise(resolve => { release = resolve; });
  repository.findUser = async username => { await gate; return find(username); };
  const pending = auth.login({ username: 'testadmin', password }, 'local');
  auth.revokeUser(1); release();
  await assert.rejects(pending, e => e.status === 401); assert.equal(auth.sessions.size, 0);
});
test('MySQL: administração bloqueia usuários antes de alterar e falha de evento reverte', async () => {
  const calls = [], rows = [{ id: 1, username: 'admin', role: 'admin', active: 1 }, { id: 2, username: 'viewer', role: 'viewer', active: 1 }];
  const connection = { beginTransaction: async () => calls.push('begin'), commit: async () => calls.push('commit'), rollback: async () => calls.push('rollback'), release: () => calls.push('release'), execute: async (sql, params) => {
    calls.push({ sql, params }); if (sql.startsWith('SELECT id, username')) return [structuredClone(rows)];
    if (sql.startsWith('UPDATE users')) return [{ affectedRows: 1 }];
    if (sql.startsWith('INSERT INTO audit_events')) throw new Error('audit failed');
    throw new Error('Unexpected query');
  } };
  const repository = new MysqlRepository({ getConnection: async () => connection });
  await assert.rejects(repository.withAudit(1, 'user.update', 'users', tx => tx.manageUpdateUser(2, { role: 'admin', active: true }, 1)));
  assert.match(calls[1].sql, /ORDER BY id FOR UPDATE/); assert.match(calls[2].sql, /^UPDATE users/);
  assert.deepEqual(calls[2].params, ['admin', true, 2]); assert.deepEqual(calls.slice(-2), ['rollback', 'release']);
  assert.equal(calls.includes('commit'), false);
});
