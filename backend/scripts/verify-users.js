import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { hashPassword } from '../src/auth.js';
import { mysqlRepository, MysqlRepository } from '../src/repositories/mysql.js';

// Dados próprios temporários. Nunca alterar conta real ou fazer COMMIT.
let repository, connection, rolledBack = false;
const username = `verify_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
try {
  repository = mysqlRepository(process.env);
  await repository.health();
  const passwordHash = await hashPassword(randomUUID());
  connection = await repository.pool.getConnection();
  await connection.beginTransaction();
  try {
    const [admins] = await connection.execute("SELECT id FROM users WHERE role = 'admin' AND active = 1 ORDER BY id LIMIT 1");
    assert.ok(admins.length, 'É necessário um administrador ativo.');
    const actorId = admins[0].id, tx = new MysqlRepository(connection);
    const created = await tx.manageCreateUser({ username, passwordHash, role: 'viewer' }, actorId);
    await tx.audit(actorId, 'user.create', 'users', created.id);
    assert.equal(created.active, true);
    for (const input of [{ role: 'admin', active: true }, { role: 'viewer', active: false }, { role: 'viewer', active: true }]) {
      const changed = await tx.manageUpdateUser(created.id, input, actorId);
      for (const event of changed.auditActions) await tx.audit(actorId, event, 'users', created.id);
      assert.equal(changed.active, input.active); assert.equal(changed.role, input.role);
    }
    await assert.rejects(tx.manageUpdateUser(actorId, { role: 'viewer', active: true }, actorId), e => e.code === 'SELF_ACCESS_CHANGE');
    const listed = (await tx.listUsers()).find(u => u.id === created.id);
    assert.deepEqual(Object.keys(listed).sort(), ['active', 'id', 'role', 'username']);
    assert.equal((await tx.manageUpdateUser(created.id, { role: 'viewer', active: true }, actorId)).replayed, true);
  } finally { await connection.rollback(); rolledBack = true; }
  const [rows] = await connection.execute('SELECT COUNT(*) AS total FROM users WHERE username = ?', [username]);
  assert.equal(rows[0].total, 0);
  console.log('OK: criação, perfis, ativação, auditoria e proteção do próprio admin no MySQL. ROLLBACK confirmado; nenhuma conta de teste permaneceu.');
} catch (error) {
  console.error(`Verificação não concluída; rollback=${rolledBack}. ${error.code ? 'Confira permissões/esquema do banco.' : error.message}`);
  process.exitCode = 1;
} finally { connection?.release(); if (repository) await repository.close(); }
