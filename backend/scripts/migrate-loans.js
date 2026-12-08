import { readFile } from 'node:fs/promises';
import { mysqlRepository } from '../src/repositories/mysql.js';

let repository;
try {
  repository = mysqlRepository(process.env);
  await repository.health();
  const [tables] = await repository.pool.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('loans', 'loan_returns')");
  if (tables.length === 2) {
    await repository.movementsReady();
    console.log('Migração 003 já presente; nenhuma alteração.');
  } else {
    if (tables.length) throw new Error('Migração parcial.');
    const sql = await readFile(new URL('../../database/003-loans.sql', import.meta.url), 'utf8');
    for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) await repository.pool.query(statement);
    await repository.movementsReady();
    console.log('Migração 003 aplicada, sem alterar estoque ou contas.');
  }
} catch {
  console.error('Migração 003 não concluída. Confira CREATE/REFERENCES com a conta de migração e eventual esquema parcial. Não apague tabelas ou reaplique 001/002.');
  process.exitCode = 1;
} finally { if (repository) await repository.close(); }
