import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MysqlRepository } from '../src/repositories/mysql.js';

test('sem configuração MySQL a inicialização falha sem substituir por memória', () => {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('DB_')) delete env[key];
  const result = spawnSync(process.execPath, ['src/server.js'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)), env, encoding: 'utf8', timeout: 5000
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /API não iniciada/);
  assert.equal(result.stdout.includes('storage=memory'), false);
});

test('adaptador MySQL mantém entrada do usuário separada da instrução SQL', async () => {
  const calls = [];
  const pool = { execute: async (sql, params) => { calls.push({ sql, params }); return [{ insertId: 1 }]; } };
  const repository = new MysqlRepository(pool);
  const drawer = { id: 1, name: "Gaveta d'água; SELECT 1", channel: 1, status: 'available' };
  await repository.saveDrawer(drawer, true);
  assert.equal(calls[0].sql.includes(drawer.name), false);
  assert.deepEqual(calls[0].params, [1, drawer.name, 1, 'available']);
});
