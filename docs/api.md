# Contrato HTTP — API v1

Base local: `http://127.0.0.1:3001/api/v1`. Corpo de escrita em JSON, limitado a 16 KiB. Sem parâmetros de consulta nesta versão. Listagens ordenadas por id, sem paginação por enquanto.

## Rotas

| Método | Caminho | Resultado |
| --- | --- | --- |
| GET | `/health` | Saúde do armazenamento e flags de integração |
| POST | `/auth/login` | Recebe username/password; cria sessão e retorna usuário/CSRF |
| GET | `/auth/me` | Retorna usuário/CSRF da sessão atual |
| POST | `/auth/logout` | Exige sessão e CSRF; revoga sessão e limpa cookie |
| GET | `/audit` | Últimos 100 eventos, id decrescente; somente admin |
| GET | `/users` | Lista contas públicas; somente admin |
| POST | `/users` | Cria conta com senha inicial; admin/CSRF |
| PUT | `/users/:id` | Atualiza perfil/ativação com estado esperado; admin/CSRF |
| GET | `/drawers` | Lista de gavetas |
| POST | `/drawers` | Cadastra gaveta; 201 e cabeçalho Location |
| GET | `/drawers/:id` | Consulta uma gaveta |
| PUT | `/drawers/:id` | Substitui os dados administrativos; exige corpo completo com mesmo id |
| GET | `/items` | Lista de itens |
| POST | `/items` | Cadastra item e quantidade inicial; 201 e Location |
| GET | `/items/:id` | Consulta um item |

Não existem rotas de exclusão, abertura, escrita de sensor ou controle do ESP32. Retirada/devolução manual foi adicionada no incremento aprovado: consultar [contrato e regras de movimentação](movimentacoes.md) para /inventory, /loans e /loans/:id/returns. Rotas conhecidas com método incorreto retornam 405 e Allow; rota desconhecida retorna 404.

## Autenticação e permissões

Somente saúde e login são públicos. Gavetas/itens exigem sessão; POST/PUT exigem perfil `admin` e cabeçalho `X-CSRF-Token`. `viewer` apenas consulta. Auditoria é restrita a `admin`. Verificações de sessão/permissão precedem método e validação dos cadastros.

Login JSON: `{"username":"seuusuario","password":"sua senha"}`. Usuário normalizado em minúsculas, 3–40 caracteres ASCII (letras/números/ponto/hífen/sublinhado), senha até 128 caracteres. Criação exige senha de 12–128 caracteres, por CLI local ou administrador autenticado no menu Usuários; sem cadastro público. Campos desconhecidos são rejeitados. Gestão de perfis/ativação e proteção das sessões: ver [contrato de contas](usuarios.md).

Resposta de login/me: `{"data":{"user":{"id":1,"username":"seuusuario","role":"admin"},"csrf":"..."}}`. Cookie `tms_session`, HttpOnly, SameSite=Strict, Path=/api/v1, Max-Age=28800; token aleatório de 256 bits, apenas hash armazenado no servidor. Não usar localStorage/sessionStorage. Sessões em memória, expiração absoluta de 8h; reinício as invalida. Logout revoga mesmo se falhar a gravação do evento. Desativar conta no banco invalida seu próximo acesso.

Tentativas de login limitadas a 10 por minuto por endereço de conexão; como há proxy loopback, limite compartilhado neste computador. Máximo de duas verificações de senha concorrentes e mil sessões. Contadores reiniciam com o processo. Proteção não substitui implantação HTTPS e política de rede, ainda não autorizadas. Cookie sem Secure é exceção restrita ao HTTP loopback; não expor o serviço na rede.

Eventos contêm id, actor (usuário ou null), action, resource, resourceId e createdAt. Ações: auth.login, auth.login_failed, auth.logout, access.denied, drawer.create/update, item.create, user.create, user.role_changed, user.activated/deactivated e movimentos descritos abaixo. Sem senhas, tokens, corpos completos ou dados antigos/novos. Não é trilha inviolável contra administrador do banco; não registra toda leitura, expiração, erro de validação ou tentativa bloqueada por CSRF/limite. Não há API de alteração/exclusão de eventos. Cadastros e mudanças de acesso são confirmados somente junto dos INSERTs de auditoria na mesma transação.

## Corpo de gaveta

```json
{"id":1,"name":"Ferramentas de medição","channel":1,"status":"available"}
```

Todos os campos obrigatórios. id e channel: inteiros de 1 a 64, sem conversão de strings. Nome: 1 a 70 caracteres após trim. status: `available` ou `maintenance`. id e canal únicos. Edição não altera identidade; duplicidade não pode sobrescrever outro cadastro. `available` significa situação administrativa, não que a porta esteja fechada/travada ou que todos os itens estejam presentes.

## Corpo de item

```json
{"code":"FER-001","name":"Paquímetro","category":"Medição","drawerId":1,"quantity":4}
```

Todos obrigatórios. Código: até 32 caracteres, letras ASCII, números, hífen e sublinhado, começando por letra/número; normalizado em maiúsculas e único. Nome: até 100 caracteres; categoria: até 70. drawerId deve apontar para gaveta existente. Quantidade: inteiro de 0 a 1.000.000. id do item é gerado pelo servidor. Não aceita disponibilidade ou estado físico enviados pelo cliente. É permitido cadastrar estoque em gaveta em manutenção, sem implicar movimentação ou liberação.

## Respostas

Sucesso: `{"data": ...}`. Listagem vazia: `{"data":[]}`. GET/PUT usam 200.

Erro: `{"error":{"code":"CONFLICT","message":"Canal já cadastrado."}}`.

| Status | Significado |
| --- | --- |
| 400 | JSON inválido ou consulta não suportada |
| 401 | Sessão ausente/expirada ou credenciais inválidas |
| 403 | Origin web não habilitada, CSRF inválido ou perfil sem permissão |
| 404 | Rota ou registro inexistente |
| 405 | Método não suportado |
| 409 | Identificação, canal ou código duplicado |
| 413 | Corpo maior que 16 KiB |
| 415 | Content-Type diferente de application/json |
| 422 | Dados inválidos, campos desconhecidos ou gaveta de item inexistente |
| 429 | Limite de tentativas/capacidade do login |
| 503 | Armazenamento indisponível; detalhes SQL/credenciais não são retornados |

Saúde retorna `status`, `storage` (`mysql` ou `memory`), `hardwareConnected: false`, `authenticationImplemented: true` e `movementsReady` (migração 003 disponível). A API não mede conectividade física nesta fase. Novos eventos: loan.create e loan.return. Movimentos e auditoria são atômicos; repetições idempotentes não geram eventos adicionais.

As respostas não são cacheáveis. Execução apenas no próprio computador; PWA integrado por proxy estrito de mesma origem com encaminhamento de Cookie/Set-Cookie e X-CSRF-Token. Clientes HTTP também precisam autenticar e enviar CSRF em escritas. Credenciais do MySQL não chegam ao frontend. Não há autenticação ou liberação offline.
