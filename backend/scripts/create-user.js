import { passwordPrompt } from './password-prompt.js';
import { credentials, hashPassword } from '../src/auth.js';
import { mysqlRepository } from '../src/repositories/mysql.js';

// Senha somente em terminal interativo, nunca em argumento, arquivo ou log.
let repository, prompt;
try {
  if (!process.stdin.isTTY) throw new Error('Execute em terminal interativo para informar a senha sem exibi-la.');
  const [rawUsername, role] = process.argv.slice(2);
  const { username } = credentials({ username: rawUsername, password: 'validation' });
  if (!['admin', 'viewer'].includes(role) || process.argv.length !== 4) throw new Error('Uso: npm.cmd run user:create -- usuario admin|viewer');
  console.log('Criação de conta TMS: verificando conexão e tabelas...');
  repository = mysqlRepository(process.env);
  await repository.health();
  if (await repository.findUser(username)) throw new Error('Usuário já existe; nenhum dado alterado.');
  console.log('Conexão OK. Digite a senha e pressione Enter; os caracteres não aparecerão.');
  prompt = passwordPrompt();
  const password = await prompt.ask('Senha (12–128 caracteres, oculta): ');
  const confirm = await prompt.ask('Confirme a senha: ');
  if (password !== confirm) throw new Error('As senhas não coincidem.');
  const hash = await hashPassword(password);
  await repository.withAudit(null, 'user.create', 'users', tx => tx.addUser(username, hash, role));
  console.log(`Usuário ${username} criado com perfil ${role}.`);
} catch (error) {
  console.error(error.code ? 'Não foi possível criar o usuário. Confira esquema/permissões e duplicidade.' : error.message);
  process.exitCode = 1;
} finally { prompt?.close(); if (repository) await repository.close(); }
