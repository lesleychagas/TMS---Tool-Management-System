import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mysqlRepository, MysqlRepository } from '../src/repositories/mysql.js';

// Teste explícito no banco configurado. Somente dados próprios em uma transação
// sempre revertida; AUTO_INCREMENT pode consumir números mesmo com rollback.
let repository, connection, rolledBack = false;
const code = `VERIFY-${randomUUID().replaceAll('-', '').slice(0, 20)}`;
try {
  repository = mysqlRepository(process.env);
  if (!await repository.movementsReady()) throw new Error('Aplique primeiro a migração 003.');
  connection = await repository.pool.getConnection();
  await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
  await connection.beginTransaction();
  try {
    const [users] = await connection.execute("SELECT id FROM users WHERE role = 'admin' AND active = 1 ORDER BY id LIMIT 1");
    const [drawers] = await connection.execute("SELECT id FROM drawers WHERE status = 'available' ORDER BY id LIMIT 1");
    assert.ok(users.length && drawers.length, 'É necessário um admin ativo e uma gaveta disponível.');
    const tx = new MysqlRepository(connection), userId = users[0].id;
    const item = await tx.createItem({ code, name: 'Verificação transacional temporária', category: 'Teste', drawerId: drawers[0].id, quantity: 4 });
    const input = { itemId: item.id, quantity: 3, requestId: randomUUID() };
    const loan = await tx.createLoan(input, userId);
    await tx.audit(userId, 'loan.create', 'loans', loan.id);
    assert.equal((await tx.createLoan(input, userId)).replayed, true);
    const returned = { quantity: 1, requestId: randomUUID() };
    const receipt = await tx.returnLoan(loan.id, returned, userId);
    await tx.audit(userId, 'loan.return', 'returns', receipt.id);
    assert.equal((await tx.returnLoan(loan.id, returned, userId)).replayed, true);
    assert.equal((await tx.listInventory()).find(i => i.id === item.id).availableQuantity, 2);
    await assert.rejects(tx.createLoan({ ...input, quantity: 3, requestId: randomUUID() }, userId), e => e.code === 'INSUFFICIENT_STOCK');
    await assert.rejects(tx.returnLoan(loan.id, { quantity: 3, requestId: randomUUID() }, userId), e => e.code === 'RETURN_EXCEEDS_LOAN');
    const final = await tx.returnLoan(loan.id, { quantity: 2, requestId: randomUUID() }, userId);
    await tx.audit(userId, 'loan.return', 'returns', final.id);
    assert.equal((await tx.listInventory()).find(i => i.id === item.id).availableQuantity, 4);
    const record = (await tx.listLoans()).find(l => l.id === loan.id);
    assert.equal(record.remainingQuantity, 0); assert.ok(record.returnedAt);
    assert.equal((await tx.listReturns(loan.id)).length, 2);
  } finally { await connection.rollback(); rolledBack = true; }
  const [items] = await connection.execute('SELECT COUNT(*) AS total FROM items WHERE code = ?', [code]);
  assert.equal(items[0].total, 0);
  console.log('OK: retirada, parcial/completa, saldo, repetição e limites no MySQL. ROLLBACK confirmado; nenhum item de teste permaneceu.');
} catch (error) {
  console.error(`Verificação não concluída; rollback=${rolledBack}. ${error.code ? 'Confira esquema/permissões do banco.' : error.message}`);
  process.exitCode = 1;
} finally { connection?.release(); if (repository) await repository.close(); }
