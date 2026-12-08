import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { passwordPrompt } from '../scripts/password-prompt.js';

test('prompt: entrada encerrada rejeita a pergunta em vez de aguardar silenciosamente', async () => {
  const input = new PassThrough(), display = new PassThrough();
  const prompt = passwordPrompt(input, display);
  const answer = prompt.ask('Senha: ');
  input.end();
  await assert.rejects(answer, /Entrada encerrada/);
  await assert.rejects(prompt.ask('Confirme: '), /Entrada encerrada/);
  prompt.close();
});
test('prompt: duas respostas são recebidas sem imprimir os valores secretos', async () => {
  const input = new PassThrough(), display = new PassThrough(); input.isTTY = true;
  let text = ''; display.on('data', chunk => { text += chunk; });
  const prompt = passwordPrompt(input, display);
  try {
    const first = prompt.ask('Senha: '); input.write('senha-ficticia\r'); assert.equal(await first, 'senha-ficticia');
    const second = prompt.ask('Confirme: '); input.write('senha-ficticia\r'); assert.equal(await second, 'senha-ficticia');
    assert.match(text, /Senha:/); assert.match(text, /Confirme:/); assert.equal(text.includes('senha-ficticia'), false);
  } finally { prompt.close(); }
});
test('CLI: execução sem terminal interativo falha com instrução explícita', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/create-user.js', import.meta.url)), 'testadmin', 'admin'], { encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 1); assert.match(result.stderr, /terminal interativo/);
});
