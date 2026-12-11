import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resetAccountPassword, reserveApiPort } from '../scripts/reset-password.js';
import { MysqlRepository } from '../src/repositories/mysql.js';

test('recuperação: usuário ausente, divergência, senha curta e cancelamento não escrevem', async () => {
  let writes = 0;
  const repository = { findUser: async () => ({ id: 7 }), withAudit: async () => { writes++; } };
  const prompt = answers => ({ ask: async () => answers.shift() });
  await assert.rejects(resetAccountPassword({ ...repository, findUser: async () => null }, 'missing', prompt([])), /não encontrado/);
  await assert.rejects(resetAccountPassword(repository, 'admin', prompt(['long-test-password', 'different-password'])), /não coincidem/);
  await assert.rejects(resetAccountPassword(repository, 'admin', prompt(['short', 'short'])), /12 e 128/);
  await assert.rejects(resetAccountPassword(repository, 'admin', { ask: async () => { throw new Error('Entrada encerrada'); } }), /Entrada encerrada/);
  assert.equal(writes, 0);
});

test('recuperação: usa hash com salt e evento local sem atribuir identidade ao operador', async () => {
  const calls = [], secret = 'isolated-reset-password';
  const repository = {
    findUser: async () => ({ id: 7 }),
    withAudit: async (actor, action, resource, operation) => {
      calls.push({ actor, action, resource });
      return operation({ resetPassword: async (username, hash) => { calls.push({ username, hash }); return { id: 7 }; } });
    }
  };
  assert.deepEqual(await resetAccountPassword(repository, 'admin', { ask: async () => secret }), { id: 7 });
  assert.deepEqual(calls[0], { actor: null, action: 'user.password_reset_local', resource: 'users' });
  assert.equal(calls[1].username, 'admin');
  assert.match(calls[1].hash, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  assert.equal(JSON.stringify(calls).includes(secret), false);
});

test('recuperação MySQL: altera somente hash e commit depende da auditoria', async () => {
  for (const scenario of ['success', 'auditFailure', 'missing']) {
    const calls = [];
    const connection = {
      beginTransaction: async () => calls.push('begin'), commit: async () => calls.push('commit'),
      rollback: async () => calls.push('rollback'), release: () => calls.push('release'),
      execute: async (sql, params) => {
        calls.push({ sql, params });
        if (sql.startsWith('SELECT')) return [scenario === 'missing' ? [] : [{ id: 7 }]];
        if (sql.startsWith('INSERT') && scenario === 'auditFailure') throw new Error('audit unavailable');
        return [{ affectedRows: 1 }];
      }
    };
    const repository = new MysqlRepository({ getConnection: async () => connection });
    const operation = repository.withAudit(null, 'user.password_reset_local', 'users', tx => tx.resetPassword('admin', 'test-hash'));
    if (scenario === 'success') await operation;
    else await assert.rejects(operation);
    assert.match(calls[1].sql, /WHERE username = \? FOR UPDATE$/);
    if (scenario !== 'missing') {
      assert.equal(calls[2].sql, 'UPDATE users SET password_hash = ? WHERE id = ?');
      assert.deepEqual(calls[2].params, ['test-hash', 7]);
      assert.deepEqual(calls[3].params, [null, 'user.password_reset_local', 'users', 7]);
    } else assert.equal(calls.some(c => c.sql?.startsWith('UPDATE')), false);
    assert.deepEqual(calls.slice(-2), [scenario === 'success' ? 'commit' : 'rollback', 'release']);
  }
});

test('recuperação: impede operação com porta da API ocupada e rejeita porta inválida', async () => {
  const { createServer } = await import('node:net');
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await assert.rejects(reserveApiPort(server.address().port), /Pare a API/); }
  finally { await new Promise(resolve => server.close(resolve)); }
  await assert.rejects(reserveApiPort(0), /PORT inválida/);
});

test('recuperação CLI: não aceita senha por entrada não interativa', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/reset-password.js', import.meta.url)), 'lesle'], { encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /terminal interativo/);
});
