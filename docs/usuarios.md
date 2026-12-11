# Gestão de usuários pela interface

Atualização de 10/12/2026: recuperação de senha disponível somente pelo terminal local, com API parada, senha oculta e auditoria atômica. Sem redefinição por HTTP. Preserva perfil, ativação e cadastros. Ver [procedimento](../README.md#recuperar-senha-de-uma-conta-existente).

Incremento autorizado após a aprovação das movimentações. Mesma arquitetura Node.js/MySQL/PWA; hardware e rede externa continuam fora do escopo. Reutiliza users/audit_events da migração 002: não há nova migração ou conta padrão.

## Funcionalidades

- Menu Usuários somente para administrador autenticado.
- Criar conta com username, senha inicial de 12–128 caracteres e perfil admin/viewer; ativa por padrão. Senha confirmada no formulário e nunca incluída em listagem, resposta ou evento.
- Alterar perfil e ativar/desativar outra conta. Username é imutável; não há exclusão, redefinição/troca de senha por HTTP, cadastro público ou MFA neste escopo.
- Manter o CLI local para provisionamento inicial. Uso normal não exige terminal.
- Conta atual não pode perder o próprio perfil administrativo nem ser desativada por si mesma. É necessário outro administrador para isso; não pode restar zero administradores ativos.
- Usuário com empréstimos em aberto não pode perder acesso de escrita: deve concluir devoluções antes de ser desativado ou virar viewer. Reativar como admin permite restaurar acesso se houve alteração administrativa direta fora da aplicação.
- Atualização compara o perfil/ativação originalmente consultados. Formulário desatualizado retorna conflito e pede Atualizar, sem sobrescrever outra alteração.

## API

Base `/api/v1`. Sessão admin obrigatória em todas as rotas; escritas também exigem CSRF. Sem CORS ou cache de dados.

| Método | Rota | Corpo | Resultado |
| --- | --- | --- | --- |
| GET | /users | — | Lista id, username, role, active |
| POST | /users | username, password, role | 201, conta pública ativa |
| PUT | /users/:id | role, active, expectedRole, expectedActive | 200, conta pública atualizada |

Somente admin/viewer; active/expectedActive são booleanos JSON. Username normalizado em minúsculas, 3–40 caracteres ASCII (letras/números/ponto/hífen/sublinhado). Campos adicionais são rejeitados. Criação armazena hash scrypt com salt, nunca senha em texto puro. Ver [execução e segurança](../backend/README.md).

GET /users/:id e DELETE não foram implementados. Mesmo PUT sem alteração retorna a conta, sem novo evento ou revogação. Não existe controle de versão persistido: expectedRole/expectedActive comparam os valores correntes, não detectam uma sequência de alterações que retorne exatamente ao estado original.

## Transações e sessões

- Escritas administrativas bloqueiam os usuários em ordem de id (FOR UPDATE), conferem novamente o administrador autor e aplicam as proteções de acesso. Isso serializa mudanças administrativas concorrentes na implantação local atual.
- Retirada/devolução confirma e mantém compartilhado o acesso do autor (FOR SHARE) antes dos locks de item/empréstimo. Assim, a restrição de uma conta não passa por cima de uma nova retirada ainda em transação e não abandona saldo pendente sem devolução.
- Criação e eventos específicos user.role_changed, user.activated e user.deactivated usam a mesma transação. Se qualquer evento falhar, a alteração é revertida.
- Após commit, a API revoga todas as sessões da conta alterada no processo. Sessão guarda também o perfil de origem; perfil divergente ou conta inativa são rejeitados no próximo acesso.
- Login em andamento é invalidado se os acessos mudarem durante sua execução, evitando emitir uma sessão que ultrapasse a revogação. Limite de duas derivações scrypt concorrentes compartilhado com login.
- Reativação não recupera cookies revogados. Login novo é necessário. Não há push para apagar imediatamente dados já desenhados em outra aba; a próxima requisição aplica a revogação. Requisições já autorizadas em outros recursos não são canceladas retroativamente.
- Garantias de revogação seguem a arquitetura atual de processo único/sessões voláteis. Alterações diretas por administrador do banco não disparam revokeUser; não administrar perfis por SQL em paralelo à API. Escalar para múltiplas instâncias exige versionamento/revogação persistida, não implementados.

Listagem não faz SELECT de password_hash. DTOs explícitos filtram todas as respostas. Senha fica somente nos campos e no envio do formulário; é limpa após a tentativa, sem armazenamento web, logs ou fila offline. Resposta perdida na criação pode ser conferida pela lista; username único impede criar duas contas com o mesmo nome.

## Banco e permissões

API precisa SELECT/INSERT/UPDATE em users, SELECT/INSERT em audit_events e SELECT em loans quando a migração 003 estiver presente. Conta da API não precisa CREATE, DROP ou DELETE. Nenhuma conta real foi criada ou alterada automaticamente para demonstrar a tela.

## Verificação

- 48 testes passaram: 37 anteriores e 11 de contas, incluindo sessão/CSRF, dados inválidos, resposta sem segredos, unicidade, concorrência, formulário desatualizado, proteção própria, empréstimos pendentes, login em andamento e rollback de conta/eventos.
- MySQL real: `npm.cmd run test:mysql-users` na pasta backend cria conta própria temporária, verifica mudança de perfil/ativação e proteção própria, e sempre executa rollback. Conferida ausência da conta após rollback. Nenhuma conta real foi modificada; AUTO_INCREMENT pode consumir números.
- `test:mysql-loans` revalidou retirada/devolução com rollback após o reforço de acesso transacional. Esses testes não comprovam COMMIT/reinício de uma alteração real ou concorrência entre duas conexões MySQL; concorrência foi exercitada em memória e SQL/ordem por conexão simulada.
- Navegador em memória isolada: senha de confirmação divergente, criação, mudança de perfil/ativação e eventos em português; login com a conta criada; menu oculto e URL bloqueada para viewer. Seletores dos testes foram ajustados para diferenciar badge/opção de select e ícone de navegação visível no desktop.
- Tela conferida em 320, 390, 768 e 1366 px sem transbordamento horizontal. Shell v6 inclui users.js; API/contas fora do cache.

Usuário confirmou que a gestão de usuários funcionou e aprovou o incremento. Próximo passo: escolher o próximo trabalho após a pausa, conforme [resumo de retomada](retomada.md). Não criar contas ou mudar acesso de terceiros automaticamente. Outro incremento exige aprovação; hardware continua adiado.
