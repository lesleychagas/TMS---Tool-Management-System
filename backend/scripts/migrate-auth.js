import { readFile } from 'node:fs/promises';
import { mysqlRepository } from '../src/repositories/mysql.js';

let repository;
try {
  repository = mysqlRepository(process.env);
  const [tables] = await repository.pool.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('users', 'audit_events')");
  if (tables.length === 2) { await repository.health(); console.log('Migração 002 já presente; nenhuma alteração.'); }
  else {
    if (tables.length) throw new Error('Migração parcial detectada; inspecione o esquema antes de continuar.');
    // Não executar 001 ou escolher banco automaticamente. Exigir cadastros existentes.
    await repository.pool.execute('SELECT id FROM drawers LIMIT 0');
    await repository.pool.execute('SELECT id FROM items LIMIT 0');
    const sql = await readFile(new URL('../../database/002-auth-audit.sql', import.meta.url), 'utf8');
    for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) await repository.pool.query(statement);
    await repository.health();
    console.log('Migração 002 aplicada. Cadastros existentes preservados.');
  }
} catch {
  console.error('Migração não concluída. Confira banco selecionado, permissão CREATE e eventual esquema parcial. Não apague tabelas; consulte database/README.md.');
  process.exitCode = 1;
} finally { if (repository) await repository.close(); }
