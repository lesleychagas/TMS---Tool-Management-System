# Retirada e devolução — somente software

Incremento autorizado para continuar sem os componentes eletrônicos. Arquitetura Node.js/MySQL/PWA preservada. Não há comando de fechadura, abertura simulada, leitura de sensor ou liberação offline. Registre apenas uma movimentação manual efetivamente conferida.

## Regras

- `items.quantity` permanece como estoque total cadastrado. Não é decrementado na retirada nem incrementado na devolução.
- Emprestado = soma de `quantity - returned_quantity` dos empréstimos do item. Disponível contábil = estoque total menos emprestado.
- Retirada: quantidade inteira entre 1 e 1.000.000, item existente, gaveta administrativamente disponível e saldo suficiente. Conta autenticada é o responsável; o corpo não pode indicar outro usuário.
- Mantidos os perfis: admin registra retiradas em seu próprio nome e devolve seus próprios empréstimos; viewer somente consulta. Não há operação em nome de terceiros ou novo perfil nesta entrega. Qualquer usuário autenticado pode consultar empréstimos e recibos.
- Devolução parcial ou total: quantidade positiva, limitada ao saldo pendente. Gaveta em manutenção não impede devolução. Devolução concluída não pode ser repetida com nova solicitação; reenvio com a chave original retorna o recibo existente.
- Sem exclusão de empréstimos/recibos, ajuste de estoque, correções retroativas, multas, prazos, reserva ou cadastro público.

## Banco e concorrência

[Migração 003](../database/003-loans.sql) adiciona apenas loans e loan_returns, com FKs e CHECKs. Já aplicada nesta instalação e verificada pelo adaptador; não reaplicar. Não modifica contas, gavetas, quantidades ou firmware.

Cada escrita ocorre em transação READ COMMITTED na mesma conexão da auditoria. Bloqueio do item com FOR UPDATE serializa retiradas/devoluções do mesmo estoque; saldo é lido após esse bloqueio, sem snapshot anterior. A retirada verifica também a situação da gaveta com leitura compartilhada. Na devolução, a ordem é item antes do empréstimo. Regras e estoque são conferidos no servidor, não apenas pelo limite do formulário. Falha de auditoria causa rollback do movimento.

Referência: [leituras bloqueantes do MySQL](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html). A aplicação protege operações feitas pela API; acesso administrativo direto ao banco deve manter essas invariantes. Deadlock/timeout pode retornar 503 sem confirmação; reutilizar a mesma chave no reenvio.

## Reenvio sem duplicação

Cada POST exige requestId UUID v4. A chave é única por tabela de empréstimos/recibos. Mesma chave, responsável, recurso e quantidade retorna 200/replayed true, sem nova escrita ou evento. Dados divergentes retornam conflito. Nova operação retorna 201/replayed false.

O navegador gera a chave antes do primeiro envio. Com resultado incerto, mantém corpo/chave apenas em memória, oculta novos formulários de movimento e oferece Tentar novamente. Não reenvia automaticamente nem cria fila offline. Ao receber sucesso, atualiza estoque/empréstimos a partir da API. Uma falha na atualização posterior não desfaz o movimento já confirmado.

Recarregar/fechar a página ou sair encerra a memória de reenvio; antes de registrar novamente uma operação incerta, consultar empréstimos/histórico para não fazer um novo lançamento manual duplicado. A proteção vale para a mesma solicitação, não para POSTs deliberados com chaves diferentes. Não há chave persistida no localStorage, cookies adicionais ou cache de API.

## Rotas adicionais

Base `/api/v1`, JSON e sessão existentes. Escritas exigem admin/CSRF.

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | /inventory | Itens com quantity, onLoanQuantity e availableQuantity |
| GET | /loans | Todos os empréstimos, usuário, item, saldo e datas |
| POST | /loans | Retirada manual para o usuário autenticado |
| GET | /loans/:id/returns | Recibos de devolução desse empréstimo |
| POST | /loans/:id/returns | Devolução parcial/total pelo responsável |

Retirada: `{"itemId":1,"quantity":2,"requestId":"UUID v4 novo"}`.

Devolução: `{"quantity":1,"requestId":"outro UUID v4 novo"}`.

Campos desconhecidos e valores não inteiros são rejeitados. Listagens sem paginação nesta versão. GET /items continua compatível com o contrato original; /inventory é a consulta apropriada para disponibilidade. Eventos loan.create referenciam loans; loan.return referencia returns (id do recibo).

Saúde inclui movementsReady. Sem migração, cadastros e login continuam funcionando, a UI não inventa disponibilidade e as rotas de movimento retornam 503/MOVEMENTS_UNAVAILABLE. Nunca executar DDL no startup.

## Verificações e limites

- 37 testes automatizados passaram: 28 anteriores e 9 de movimentação, incluindo concorrência, reenvio, perfis/CSRF, limites, manutenção e rollback por falha de auditoria.
- Navegador isolado em memória: retirada, parcial/completa, recarga, perfil de consulta e resposta perdida após gravação seguida de reenvio sem duplicação de empréstimo/evento.
- Movimentações, estoque e dashboard em 320, 390, 768 e 1366 px sem transbordamento horizontal da página.
- MySQL real: `npm.cmd run test:mysql-loans` na pasta backend criou dados próprios temporários dentro de uma única transação, testou retirada, parcial/completa, saldo, limites e repetição, e confirmou rollback. Nenhum item de teste permaneceu. AUTO_INCREMENT pode consumir números mesmo com rollback.
- O teste real não confirma COMMIT/persistência após reiniciar de um movimento de produção nem concorrência entre duas transações MySQL. Concorrência foi exercitada no repositório em memória e ordem transacional por conexão simulada; leituras/bloqueios SQL e regras foram executados no teste real com rollback.
- Usuário aprovou o incremento integrado e solicitou continuidade. O escopo entregue está encerrado com os limites de teste descritos acima; não presumir teste adicional de reinício/COMMIT além do registrado. Próximo incremento de software em definição, mantendo hardware adiado. Não criar dados reais de teste silenciosamente.
