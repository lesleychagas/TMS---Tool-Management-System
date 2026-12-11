# API TMS — execução local

Recuperação local de senha: com todas as instâncias da API paradas, execute na raiz em PowerShell interativo: & "C:\Program Files\nodejs\node.exe" --env-file=backend/.env backend/scripts/reset-password.js lesle. Nova senha e confirmação ocultas, 12–128 caracteres. Preserva perfil, ativação e cadastros. Atualiza somente hash e registra user.password_reset_local (ator NULL) na mesma transação; falha reverte. Porta PORT reservada durante o comando; parar também cópias em outras portas. Reiniciar a API encerra sessões antigas. Sem migração ou HTTP. O acesso ao terminal/configuração privada MySQL autoriza a operação. Ver [procedimento](../README.md#recuperar-senha-de-uma-conta-existente).

Backend Node.js/JavaScript com MySQL, login real e auditoria; PWA conectado por proxy local. Empréstimos e devoluções manuais implementados no incremento aprovado; nenhum comando de hardware. Ver [movimentações](../docs/movimentacoes.md).

## Preparação

Node.js 22.9+ e dependências do lockfile:

```powershell
cd backend
npm.cmd ci --ignore-scripts
npm.cmd test
```

A configuração privada fica em `.env`, a partir de `.env.example`. Não compartilhar senhas. Não há fallback para memória e nenhuma migração roda no startup.

## Ativação da etapa 6

1. Preservar o banco TMS existente, com gavetas e itens. Não reaplicar o esquema inicial.
2. Aplicar [002-auth-audit.sql](../database/002-auth-audit.sql) somente em instalação que ainda não a tenha. Nesta instalação, migrações e conta pessoal já existem: não repetir SQL ou provisionamento. Ver [procedimento](../database/README.md).
3. No terminal interativo desta pasta, criar a conta pessoal:

```powershell
npm.cmd run user:create -- seuusuario admin
```

A senha (12–128 caracteres) e confirmação são digitadas sem eco no terminal. Não são argumentos, variáveis de ambiente, logs ou arquivos. Usuário: 3–40 letras ASCII/números/ponto/hífen/sublinhado, convertido em minúsculas. Sem conta padrão; nome existente é recusado, não sobrescrito. Use `viewer` para conta somente consulta. O CLI local permanece para provisionamento inicial. Administradores já autenticados podem criar contas e alterar perfil/ativação no menu Usuários, com auditoria; sem redefinição de senha ou MFA. Ver [gestão de contas](../docs/usuarios.md).

4. Iniciar a API:

```powershell
npm.cmd start
```

5. Em outro terminal na raiz: `node pwa/server.cjs`. Acessar http://127.0.0.1:4173 e entrar com a conta criada. Reiniciar instâncias antigas do proxy/API.

Esquema ausente ou falha de acesso impede abertura da API. O comando `npm.cmd run db:auth` executa somente a migração 002 caso nenhuma das duas tabelas exista e a conta tenha CREATE/REFERENCES; não eleva privilégios. Em esquema parcial, interrompe sem tentar apagar/recriar tabelas. Não conceder DDL à aplicação apenas para fazê-lo funcionar.

## Perfis e sessões

- `admin`: consulta, cria/edita gavetas, cria itens, consulta últimos 100 eventos e registra retiradas/devoluções em seu próprio nome.
- `viewer`: consulta gavetas/itens, sem alterações ou auditoria.
- `admin` também gerencia contas: criação, perfil e ativação. Próprio acesso administrativo protegido, pelo menos um admin ativo e bloqueio de restrição se houver empréstimos abertos. PUT exige estado esperado para não sobrescrever formulário desatualizado.
- Login/logout e sessão de 8h absoluta; reiniciar a API encerra todas as sessões.
- Senhas: scrypt assíncrono N=32768, r=8, p=3, salt aleatório 16 bytes, hash 64 bytes. Comparação de tamanho constante. Sem novos pacotes.
- Cookie HttpOnly/SameSite=Strict; CSRF obrigatório nas escritas e logout. Token/CSRF não persistidos no armazenamento web.
- Login limitado a 10 tentativas por minuto por endereço (compartilhado via loopback), duas verificações concorrentes e mil sessões; estado de limitação não persiste ao reiniciar.
- A API e proxy escutam exclusivamente no loopback. Acesso por rede/HTTPS não foi liberado. Cookie Secure deve ser habilitado antes de implantação HTTPS; a exceção atual é HTTP local.
- Desativar uma conta (`active = 0`) no banco faz sua próxima requisição ser negada. Sem interface de administração remota.

## Auditoria

Cadastro/movimento e evento na mesma conexão/transação MySQL; erro no evento provoca rollback da escrita. Eventos de entrada, falha de entrada, saída, escrita negada por perfil, criação/edição de cadastros, retirada e devolução; sem senhas/tokens/corpos. Logout revoga a sessão mesmo se o registro de saída falhar. Não há eventos de hardware ou movimentação fictícios. Histórico não é inviolável contra administrador do banco. Ver [contrato](../docs/api.md) para limites de cobertura.

## Modo memória e testes

`npm.cmd run start:memory` continua explicitamente volátil, agora também protegido por login e inicialmente sem contas. Não é demonstração com credenciais prontas. Os testes semeiam usuários exclusivamente em suas instâncias isoladas; nenhuma senha de testes é provisionada no MySQL.

48 testes automatizados de cadastros, autenticação, prompt, movimentos e gestão de contas. Onze testes novos de contas cobrem perfis/ativação, CSRF, validação, respostas sem segredos, revogação e login concorrente, proteção de admin, formulário desatualizado, empréstimos e rollback. Navegador validado em memória isolada. `test:mysql-users` e `test:mysql-loans` passaram no MySQL real com rollback, sem manter conta/item de teste; não comprovam COMMIT/reinício ou concorrência entre duas conexões MySQL. Ver [histórico](../docs/historico.md), [contas](../docs/usuarios.md) e [movimentações](../docs/movimentacoes.md).

Teste explícito de contas: `npm.cmd run test:mysql-users`. Reutiliza users/audit_events, cria somente conta temporária e verifica ausência após rollback. Pode consumir números AUTO_INCREMENT; não altera a conta real do administrador nem faz COMMIT.

## Migração e teste de movimentações

Nesta instalação, [003-loans.sql](../database/003-loans.sql) já foi aplicada e conferida. Em instalação nova, aplicar uma única vez após 001/002 com conta administrativa, sem dar CREATE à API. Alternativa para ambiente de migração com permissões próprias: `npm.cmd run db:loans`. Nunca há DDL no startup; esquema parcial não é apagado/recriado.

Saúde retorna movementsReady. Sem migração, login/cadastros continuam disponíveis e a interface informa que movimentos não estão ativados. Não existe fallback fictício de disponibilidade.

Teste explícito no banco configurado: `npm.cmd run test:mysql-loans` nesta pasta. Exige um admin ativo e gaveta disponível; cria item/empréstimos/recibos próprios em transação sempre revertida, sem COMMIT. Pode consumir números AUTO_INCREMENT. Não executa hardware nem pede a senha pessoal. Não é necessário reexecutar após a validação registrada sem novas mudanças.

Referências técnicas: [scrypt do Node.js](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback), [sessões OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
