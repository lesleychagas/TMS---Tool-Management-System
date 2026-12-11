import { createServer } from 'node:net';
import { pathToFileURL } from 'node:url';
import { passwordPrompt } from './password-prompt.js';
import { credentials, hashPassword } from '../src/auth.js';
import { mysqlRepository } from '../src/repositories/mysql.js';

// Reserva a porta durante a recuperação: sessões da API anterior devem estar encerradas.
export async function reserveApiPort(port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida.');
  const guard = createServer(socket => socket.destroy());
  await new Promise((resolve, reject) => {
    guard.once('error', reject);
    guard.listen(port, '127.0.0.1', resolve);
  }).catch(error => {
    if (error.code === 'EADDRINUSE') throw new Error('Pare a API antes de redefinir a senha (Ctrl+C no terminal da API).');
    throw new Error('Não foi possível reservar a porta da API.');
  });
  return () => new Promise((resolve, reject) => guard.close(error => error ? reject(error) : resolve()));
}

export async function resetAccountPassword(repository, username, prompt) {
  // Verificação de existência sem imprimir dados privados; a transação verifica novamente.
  if (!await repository.findUser(username)) throw new Error('Usuário não encontrado; nenhum dado alterado.');
  const password = await prompt.ask('Nova senha (12–128 caracteres, oculta): ');
  const confirmation = await prompt.ask('Confirme a nova senha: ');
  if (password !== confirmation) throw new Error('As senhas não coincidem; nenhum dado alterado.');
  const passwordHash = await hashPassword(password);
  return repository.withAudit(null, 'user.password_reset_local', 'users', tx => tx.resetPassword(username, passwordHash));
}

async function main() {
  let repository, prompt, release;
  try {
    if (!process.stdin.isTTY) throw new Error('Execute em terminal interativo para informar a senha sem exibi-la.');
    if (process.argv.length !== 3) throw new Error('Uso: npm.cmd run user:reset-password -- usuario');
    const { username } = credentials({ username: process.argv[2], password: 'validation' });
    release = await reserveApiPort(Number(process.env.PORT ?? 3001));
    repository = mysqlRepository(process.env);
    await repository.health();
    console.log(`Recuperação local da conta ${username}. Perfil, ativação e cadastros serão preservados.`);
    prompt = passwordPrompt();
    await resetAccountPassword(repository, username, prompt);
    console.log('Senha redefinida e auditoria registrada. Reinicie a API e entre com a nova senha.');
  } catch (error) {
    console.error(error.code ? 'Falha na recuperação. Verifique a conexão, o esquema e as permissões do banco.' : error.message);
    process.exitCode = 1;
  } finally {
    prompt?.close();
    try { if (repository) await repository.close(); }
    finally { if (release) await release(); }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
