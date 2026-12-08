import { createApp } from './app.js';
import { MemoryRepository } from './repositories/memory.js';
import { mysqlRepository } from './repositories/mysql.js';

let repository;
try {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida.');
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--memory') || args.length > 1) throw new Error('Argumentos inválidos.');
  repository = args.includes('--memory') ? new MemoryRepository() : mysqlRepository(process.env);
  await repository.health();
  const server = createApp(repository);
  server.on('error', async () => {
    console.error('Não foi possível iniciar a API local. Confira a porta e a configuração.');
    await repository.close();
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`TMS API: http://127.0.0.1:${port}/api/v1/health | storage=${repository.mode}`);
    if (repository.mode === 'memory') console.log('Modo volátil explícito: os dados serão perdidos ao encerrar.');
    console.log('Autenticação obrigatória. Sem integração com hardware. Acesso limitado a este computador.');
  });
  let closing = false;
  async function shutdown() {
    if (closing) return;
    closing = true;
    server.close(async () => { await repository.close(); });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch {
  console.error('API não iniciada. Verifique PORT, DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD e o esquema MySQL. Para testes locais sem banco, use --memory explicitamente.');
  if (repository) await repository.close();
  process.exitCode = 1;
}
