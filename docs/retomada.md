# Retomada do TMS

Atualização de 10/12/2026: usuário autorizou recuperação local de senha após dificuldade de login. CLI implementado; ver [procedimento](../README.md#recuperar-senha-de-uma-conta-existente). API e outras cópias devem estar paradas; porta reservada durante o comando. Nova senha/confirmacão ocultas, 12–128 caracteres. Atualiza somente hash com auditoria transacional, ator NULL. Nenhuma senha real alterada pelo agente, nenhuma migração ou conta nova. 53 testes passaram; recuperação SQL validada com conexão simulada, não no MySQL real. Pendente usuário executar o comando, reiniciar API/PWA e confirmar login. Não solicitar senha na conversa. Hardware e outros incrementos seguem fora do escopo.

'vamos continuar'
Atualizado em **05/12/2026**, após o usuário confirmar que a gestão de usuários funcionou e pedir para salvar o contexto antes de desligar o computador.

## Onde paramos

**Gestão de usuários implementada, testada e aprovada pelo usuário.** Não é necessário pedir nova revisão desse incremento. Não há código pendente de salvamento informado ou migração a aplicar nesta instalação.

Entregas atuais:

- PWA HTML/CSS/JavaScript com layout desktop/mobile, login real e proxy de mesma origem.
- Backend Node.js/HTTP nativo, driver mysql2 e MySQL 8.0.46. Sem mudança de arquitetura.
- Cadastro/consulta/edição de gavetas; cadastro/consulta de itens.
- Login/logout, sessões de 8h em memória, cookie HttpOnly/SameSite, CSRF e auditoria. Reiniciar API exige novo login.
- Retirada/devolução **manual, somente software**, com empréstimo vinculado ao usuário, parcial/total, saldo contábil, transações e proteção contra reenvio duplicado.
- Gestão de usuários pelo menu: criar conta, alterar perfil, ativar/desativar. Próprio admin protegido, pelo menos um admin ativo, empréstimos pendentes impedem restringir acesso de quem precisa devolver. Sessões revogadas quando o acesso muda; formulário desatualizado não sobrescreve outra alteração.
- Perfis existentes: admin gerencia e registra empréstimos em seu próprio nome; viewer somente consulta. Não há perfil de operador, operação em nome de terceiros, exclusão de contas, renomeação ou redefinição de senha por HTTP.
- PWA offline mantém somente shell estático (cache v6, incluindo loans.js/users.js), nunca API, contas, senhas ou fila de escritas.

## Aprovações que não devem ser perguntadas novamente

- Integração API/MySQL/PWA, adaptação mobile, autenticação/auditoria e movimentações manuais foram autorizadas e aprovadas.
- Gestão de usuários também foi autorizada; última confirmação: “Ok, funcionou”.
- Hardware foi explicitamente adiado por falta de componentes. Não retomar bancada, upload, conexão ou energização automaticamente.
- **Próximo incremento ainda não escolhido nem autorizado:** opções já apresentadas foram relatórios e instalação/validação do PWA no Windows. Recomendar relatórios de estoque/empréstimos como próxima opção, definindo o escopo e aguardando aprovação antes de implementar. Não interpretar o pedido de salvar contexto como autorização para novo desenvolvimento.

## Abrir amanhã

Abrir dois terminais PowerShell **na raiz do projeto**. O nome curto `node` apresentou comportamento sem saída no terminal do usuário; executar pelo caminho completo funcionou. Usar estes comandos conhecidos:

Terminal 1 — API com a configuração local existente:

```powershell
& "C:\Program Files\nodejs\node.exe" --env-file=backend/.env backend/src/server.js
```

Terminal 2 — PWA/proxy:

```powershell
& "C:\Program Files\nodejs\node.exe" pwa/server.cjs
```

Acessar http://127.0.0.1:4173. Login pessoal existente: **lesle**, perfil admin. A senha pertence ao usuário e nunca foi compartilhada; não solicitar na conversa, consultar hashes, redefinir ou recriar a conta. Credenciais MySQL permanecem no arquivo privado de ambiente do backend, fora da interface e ignoradas no versionamento.

As portas são API 3001 e PWA 4173, apenas loopback. 3002/4174 foram usadas somente para testes em memória e não são a instalação real. Não abrir o link antigo 4174 para uso normal. Reiniciar o computador/API encerra sessões, não os cadastros MySQL. Se o banco não responder, verificar o serviço local MySQL80 sem mudar para root ou fallback em memória.

Nesta pausa, as quatro portas foram consultadas e estavam sem servidor acessível. Instâncias antigas gerenciadas já não estavam disponíveis; nenhum processo alheio ou serviço MySQL foi encerrado pelo agente.

## Banco: não repetir migrações

Já aplicadas e verificadas:

1. [001-initial.sql](../database/001-initial.sql): drawers/items.
2. [002-auth-audit.sql](../database/002-auth-audit.sql): users/audit_events.
3. [003-loans.sql](../database/003-loans.sql): loans/loan_returns.

**Não há migração 004.** Gestão de usuários reutilizou o esquema. Conta da aplicação sem CREATE; DDL anterior foi feito pelo usuário no Workbench com conta administrativa. Não ampliar privilégios da API, reaplicar SQL, apagar tabelas ou trocar configuração existente. SQL é parametrizado; alterações e auditoria usam a mesma transação.

## Testes e limites registrados

- **48 testes automatizados passaram**, zero falhas. Comando na raiz: `npm.cmd test --prefix backend`.
- `npm.cmd run test:mysql-users --prefix backend` e `npm.cmd run test:mysql-loans --prefix backend` passaram no banco real com **rollback** e ausência dos dados temporários confirmada. Não manter contas/itens de teste ou assumir que houve COMMIT desses testes. AUTO_INCREMENT pode ter lacunas.
- Navegador: fluxos de contas e empréstimos em memória isolada; login, viewer bloqueado, auditoria, parcial/completa e resposta perdida seguida de reenvio sem duplicar.
- Layout de usuários em 320/390/768/1366 px sem transbordamento; outras telas verificadas nos incrementos anteriores.
- Usuário aprovou pessoalmente login/dashboard/histórico, movimentações e gestão de usuários na versão integrada.
- Não foi verificada concorrência entre duas transações MySQL reais ou persistência de alterações de conta/movimento de teste após COMMIT/reinício. Concorrência foi testada em memória e ordem SQL com conexão simulada; não ampliar as alegações de teste.
- Instalação pelo diálogo do Windows e celular físico/Android/iOS ainda não validados. Sem acesso pela rede ou publicação.
- Nesta pausa, somente documentação e consulta de disponibilidade de portas; não repetir a suíte sem mudança ou nova necessidade de verificação.

## Hardware permanece fora do escopo

Placa fotografada: ESP32-WROOM-32, 38 pinos, USB-C. Não usar a hipótese anterior S3 N16R8. PlatformIO com perfil genérico esp32dev, Arduino e plataforma Espressif32 6.12.0: compilação mínima passou, **sem upload e sem GPIO/I2C/cargas**. Capacidade física de flash/fabricante/revisão não medidos. MCP23017 e demais componentes ainda indisponíveis. Nenhuma fechadura foi acionada ou simulada como aberta.

## Fontes para aprofundar

- [Plano e marcos](plano-desenvolvimento.md) — ler primeiro o marco mais recente; registros antigos abaixo são históricos.
- [Histórico completo](historico.md).
- [Decisões](decisoes.md).
- [Usuários: regras, API e limites](usuarios.md).
- [Movimentações: regras, API e limites](movimentacoes.md).
- [Contrato HTTP](api.md), [backend](../backend/README.md) e [banco](../database/README.md).

Arquivos já salvos no disco local; este resumo não é backup externo nem confirmação de commit Git. Git não estava disponível no PATH durante a investigação inicial. Não foi criado repositório remoto, enviado código ou alterada configuração do Codex.
