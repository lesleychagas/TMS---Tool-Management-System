# Preparação MySQL

## Estado atual

**Gestão de usuários:** interface administrativa implementada sobre users/audit_events já existentes, sem migração adicional. API requer SELECT/INSERT/UPDATE em users e SELECT/INSERT em audit_events; não precisa DDL/DELETE. `test:mysql-users` confirmou criação/perfis/ativação/auditoria em transação revertida, sem manter conta temporária ou modificar contas reais. Regras de empréstimos/concorrência/sessões: [gestão de contas](../docs/usuarios.md).

**Incremento de movimentações:** [003-loans.sql](003-loans.sql) já presente e verificada. Adiciona loans/loan_returns com FKs e CHECKs; não altera contas/estoque. A conta da aplicação precisa SELECT/INSERT em ambas e UPDATE em loans, além das permissões anteriores (grants por banco podem já abranger as novas tabelas). Sem DELETE/DDL na API. Não reaplicar scripts 001/002/003 nesta instalação. Teste real de retirada, devolução parcial/completa, repetição e saldo executado com rollback; nenhum item de teste permaneceu. Pode haver lacunas de AUTO_INCREMENT. Detalhes em [movimentações](../docs/movimentacoes.md).

Banco TMS existente em MySQL 8.0.46 com gavetas e itens, integrado anteriormente ao PWA. Não reaplicar [001-initial.sql](001-initial.sql) nesse banco. Autenticação e auditoria exigem a migração aditiva [002-auth-audit.sql](002-auth-audit.sql).

Migração aplicada pelo usuário no Workbench e verificada pelo adaptador: as quatro tabelas estão acessíveis. Conta pessoal lesle criada pelo usuário: consulta posterior confirmou perfil admin ativo e evento user.create persistido. Usuário confirmou login, Visão geral e Histórico; auth.login foi confirmado em conexão posterior ao MySQL. Não recriar essa conta nem reaplicar a migração. A conta da aplicação continua sem precisar de CREATE. Testes transacionais de cadastros desta etapa foram isolados/simulados; não foi inserido cadastro de teste no banco real para testar auditoria.

## Aplicar migração 002 no banco existente

1. No MySQL Workbench, conectar com conta administrativa local. Não enviar credenciais na conversa nem mudar o backend para usar root.
2. Selecionar explicitamente o banco TMS que já contém drawers/items e conferir o schema ativo. Fazer backup pelos procedimentos locais antes de DDL; DDL MySQL produz commits implícitos.
3. Executar [002-auth-audit.sql](002-auth-audit.sql) uma única vez. Ele contém somente CREATE TABLE users/audit_events e não altera ou apaga gavetas/itens. Se uma tabela já existir ou houver falha parcial, inspecionar antes de repetir; não apagar tabelas automaticamente.
4. Verificar permissões da aplicação: SELECT/INSERT/UPDATE em users, SELECT/INSERT em audit_events e permissões das tabelas de estoque/movimentos. A API agora cria contas por rota restrita a administrador com CSRF e auditoria; o CLI inicial reutiliza o ambiente local. Se os grants forem por banco, podem já abranger as tabelas. Não conceder CREATE/DROP/DELETE ou acesso a outros bancos à API.
5. Criar a conta pessoal em terminal interativo:

```powershell
cd backend
npm.cmd run user:create -- seuusuario admin
```

Senha de 12–128 caracteres digitada duas vezes sem exibição. Não existe senha padrão. Usar `viewer` para somente consulta. O comando falha caso o usuário já exista e não redefine senhas.

Executar no Terminal PowerShell do VS Code, não no editor SQL ou botão Run Code. O CLI mostra “Criação de conta TMS: verificando conexão e tabelas...”, depois “Conexão OK” e o pedido de senha. Após digitar cada senha, pressionar Enter. Cancelamento/fim da entrada gera mensagem explícita e não cria conta. Se não aparecer sequer a primeira mensagem, conferir onde o comando foi executado.
6. `npm.cmd start` na pasta backend; em outro terminal na raiz, `node pwa/server.cjs`. Entrar em http://127.0.0.1:4173. O startup verifica as quatro tabelas e falha se a migração estiver ausente.
7. Conferir login, consultas e histórico do evento user.create/login. Para testar gravação em banco real, utilizar cadastro deliberado do usuário e conferir que o evento e o cadastro permanecem após reiniciar a API. Não inserir dados de testes silenciosamente.

Alternativa para conta de migração já configurada no ambiente com permissões próprias: `npm.cmd run db:auth` na pasta backend. O script checa a existência das tabelas e não executa migrações no startup; não solicita ou amplia privilégios.

## Modelo

- drawers: identificação/canal únicos entre 1 e 64; situação administrativa.
- items: código único, gaveta obrigatória via FK, quantidade inicial inteira de 0 a 1.000.000.
- users: usuário único normalizado em minúsculas, hash scrypt com salt, perfil admin/viewer, active e criação.
- audit_events: ator opcional com FK users, ação/recurso/id e horário do banco. Não armazena senha, token ou cópia dos cadastros. Somente leitura/INSERT pela aplicação; sem rota de alteração/exclusão. Retorna até 100 eventos recentes; retenção/arquivo ainda não implementados.
- loans: item/usuário, quantidade retirada/devolvida, chave UUID única, datas. A quantidade total de items permanece inalterada; saldo calculado pelos empréstimos pendentes.
- loan_returns: recibos imutáveis de devolução parcial/total com usuário, quantidade, chave UUID única e data. Contador em loans e recibo são gravados junto da auditoria, na mesma transação.

Todas as tabelas InnoDB. Cadastro e evento usam transação na mesma conexão e rollback em falha. Não significa proteção contra administrador do banco nem auditoria imutável externa. Sessões e limitadores são voláteis no processo da API, não tabelas do banco.

## Banco novo (somente instalações novas)

MySQL 8.0.16+ por CHECK efetivo. Criar banco vazio próprio com charset utf8mb4, selecionar explicitamente e aplicar primeiro 001, depois 002 e 003. Usar usuário local próprio e parâmetros de `.env.example`. Não reaplicar scripts em instalação existente. Sem fallback automático de MySQL para memória, múltiplos statements habilitados ou SQL fornecido pelo navegador.

Referências: [CHECK MySQL](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html), [mysql2](https://sidorares.github.io/node-mysql2/docs). Veja [execução](../backend/README.md), [contrato](../docs/api.md) e [histórico](../docs/historico.md).
