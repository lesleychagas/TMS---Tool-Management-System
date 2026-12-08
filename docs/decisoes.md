# Registro de decisões

## 2026-12-05 — Gestão de usuários autorizada

- Usuário pediu continuidade após recomendação de gerir contas pela interface; mantidos admin/viewer, mesma arquitetura e banco, sem nova migração ou dependência.
- Criação com senha inicial, perfil e ativação; sem renomeação, exclusão, reset de senha, cadastro público ou MFA. CLI preservado para bootstrap local; uso normal pode ser feito no PWA.
- Admin não perde o próprio acesso. Verificação de pelo menos um admin ativo e do autor atual ocorre com usuários bloqueados em ordem consistente na transação. Empréstimos pendentes impedem desativar/demover quem precisa devolvê-los.
- Para compatibilizar empréstimos com gestão de acesso, retirada/devolução valida e bloqueia o autor com FOR SHARE antes de item/loan. Outros pedidos já autorizados não são cancelados retroativamente.
- PUT compara expectedRole/expectedActive com estado atual, sem novo campo de versão. Evita sobrescrever estado diferente por formulário antigo; não promete detectar sequência ABA com mesmos valores finais.
- Eventos específicos de perfil/ativação, sem senha/hash; alteração e eventos atômicos. Memória de teste também reverte usuários e seus próprios eventos, preservando eventos concorrentes alheios.
- Revogação de todas as sessões do alvo após commit; perfil original verificado por sessão e login em andamento invalidado quando acessos mudam. Processo único atual; múltiplas instâncias exigiriam estratégia persistida própria.
- Testes com dados próprios/revertidos, sem criar conta real, mudar senha ou acesso pessoal em nome do usuário. Próximo incremento/hardware não antecipados.

## 2026-12-05 — Retirada/devolução manual autorizadas para adiar bancada

- Usuário informou falta de componentes e aprovou proposta de antecipar software de empréstimos/devoluções; nenhuma mudança de arquitetura ou protocolo de hardware.
- Quantidade inicial continua estoque total; disponibilidade contábil calculada pela soma de saldos pendentes. Não representar disponibilidade física medida.
- Preservados admin e viewer: admin registra em seu próprio nome e devolve seus empréstimos; viewer somente consulta. Sem lançamento por terceiros, reserva, ajuste de estoque ou exclusão.
- Devoluções parciais com recibos próprios, contador de devolvido limitado à retirada e evento referenciando o recibo. Retirada bloqueada em manutenção; devolução permitida.
- UUID por operação impede duplicar reenvio com mesma chave/dados. Resultado incerto no PWA mantém solicitação somente em memória e oferece repetição; sem fila offline ou envio automático. Fechar/recarregar exige consultar histórico antes de novo lançamento manual.
- Transação READ COMMITTED, item bloqueado antes de saldo/loan, leitura corrente e escrita/auditoria na mesma conexão. Sem substituição de Node/MySQL/HTML/CSS/JavaScript e sem novas dependências. Referência: [MySQL locking reads](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html).
- Migração 003 aditiva, explícita e já verificada nesta instalação. Sem migração, recursos antigos continuam disponíveis; novo saldo não é inventado.
- Testes reais restritos a dados próprios com rollback. Não inserir empréstimos legítimos em nome do usuário automaticamente; revisão integrada pendente. Hardware continua fora do escopo.

## Etapa 6 — autenticação e auditoria autorizadas (2026-12-04)

- Mantidos Node.js/HTTP nativo/MySQL e o mesmo PWA; sem novos serviços, framework, dependências ou mudança da arquitetura.
- Perfis iniciais: admin (cadastros e histórico) e viewer (consulta); autorização no backend, não apenas botões ocultos.
- Hash scrypt assíncrono N=32768/r=8/p=3 com salt aleatório. Senha de 12–128 caracteres ao criar conta; CLI interativo sem eco e sem senha padrão. Provisionamento exige acesso local ao ambiente; não há cadastro público, redefinição de senha ou gestão de usuários via HTTP.
- Sessões opacas aleatórias em cookie HttpOnly/SameSite=Strict e CSRF por sessão. Expiração absoluta de 8h; apenas hashes de tokens no processo; reinício encerra sessões. Limite de login compartilhado via loopback e de concorrência de hashes. Sem JWT ou persistência em armazenamento web.
- Exceção de cookie sem Secure restrita ao HTTP loopback atual; rede/HTTPS exigem incremento próprio. Não liberar rede nesta etapa.
- Auditoria de acesso e cadastros, últimos 100 eventos para administrador; sem senha/token/corpo completo. Cadastro e evento na mesma transação MySQL. Sem promessa de histórico inviolável contra administrador do banco.
- Migração 002 é aditiva e explícita, nunca automática no startup. Conta atual sem CREATE: aplicação administrativa pendente, sem elevação de privilégios da aplicação. Usuário e senha pessoais ainda não criados.
- Referências: [Node.js scrypt](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback) e [OWASP sessões](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## Confirmado pelo escopo recebido

- Desenvolvimento incremental e aprovação antes de avançar de etapa.
- PWA para Windows e experiência mobile com identidade compartilhada.
- Prioridade imediata: planejar telas para prints do curso.
- ESP32 com PlatformIO dentro do VS Code.
- Cadeia ESP32 → I2C → MCP23017 → MOSFET → fechadura mantida.
- Node.js, JavaScript, HTML e CSS como base proposta; MySQL consta da arquitetura, mas também das decisões pendentes, portanto exige confirmação antes da configuração.
- Temporização local não bloqueante, desligamento independente da rede e saídas inicialmente desligadas.

## Propostas aguardando aprovação

- Antecipar protótipo visual da etapa 4 após a documentação inicial, usando dados fictícios.
- Separar PWA em pasta própria e manter pastas preexistentes de desktop e mobile sem escolher tecnologia nativa.
- Recomendações de confiabilidade detalhadas na [análise da arquitetura](arquitetura.md), especialmente proteção independente contra saída retida.

### Atualização após aprovação

A antecipação visual foi aprovada e executada com HTML/CSS/JavaScript, dados em memória e servidor estático local, sem implantação externa. Não altera decisões de backend, hardware ou aplicativo mobile. As recomendações elétricas continuam pendentes. PlatformIO não foi configurado neste incremento.

### Revisão visual e autorização da etapa 2

O usuário aprovou o visual e autorizou a próxima etapa. Foram removidos rótulos acadêmicos, demonstração e usuários fictícios da interface, preservando dados em memória e ausência de integração. A preparação PlatformIO começou, sem configuração ativa por falta de identificação da placa. Extensão e Core já estão disponíveis localmente. Sem escolha de board, framework, GPIO ou upload; não houve mudança de arquitetura.

## Pendências e momento de resolução

Atualização de identificação: usuário informou inicialmente ESP32-WROOM-32 e depois corrigiu para ESP32-S3-WROOM-1 N16R8, USB Tipo-C, com 38 pinos contados, embora a descrição comercial cite 44PIN. Considerar ESP32-S3 como identificação mais recente declarada; correspondência da placa física e board PlatformIO ainda pendentes de foto/inscrição ou link exato. Não foram alterados GPIOs, framework ou configuração ativa.

**Atualização após as fotos (substitui a hipótese acima):** inscrição física ESP32-WROOM-32 legível, placa de 38 pinos com USB-C. Não utilizar perfil ESP32-S3 nem assumir N16R8. Fabricante/revisão exatos e capacidade física de flash continuam não verificados. Adotado perfil genérico `esp32dev` apenas para compilação, Arduino e plataforma `platformio/espressif32@6.12.0`. Sem pinagem ou upload. Ver [configuração e limites](../firmware/README.md).

| Decisão | Resolver antes de |
| --- | --- |
| Modelo exato e revisão da placa ESP32 | Configurar board, pinagem e upload no PlatformIO |
| Framework ESP32 (Arduino ou ESP-IDF) | Criar projeto compilável |
| MOSFETs, diodos, resistores e proteções | Montar estágio de potência |
| Fonte, cabos, conectores e simultaneidade | Alimentar cargas reais |
| Tempo máximo permitido da trava | Testar energização real |
| Reset coordenado e corte independente | Validar segurança do acionamento |
| Protocolo, autenticação do controlador, Wi-Fi ou Ethernet | Implementar comunicação de rede |
| Confirmação de MySQL e implantação local | Configurar persistência |
| Interface e entradas adicionais para sensores | Comprar hardware e definir pinagem |
| Tecnologia do aplicativo mobile | Iniciar etapa 5 |
| Necessidade de aplicativo Windows nativo | Qualquer implementação específica em desktop |
| Uso de 60 fechaduras em 64 saídas | Consolidar mapeamento final |

Não há autorização implícita para substituir componentes ou pressupor especificações desconhecidas.

## Etapa 3 autorizada — decisões de implementação

- Aprovação explícita do usuário para API/backend Node.js e preparação MySQL. MySQL mantido como persistência prevista, sem substituição por outro banco.
- HTTP nativo do Node.js e driver mysql2, com lockfile; sem mudança da linguagem JavaScript e sem framework web adicional.
- API de gavetas e cadastro/consulta de itens; estado administrativo da gaveta separado de estado físico. Quantidade inicial não é disponibilidade inferida.
- MySQL como modo padrão, sem fallback para memória; modo volátil apenas por opção explícita de desenvolvimento/teste.
- Esquema SQL manual para banco novo; não aplicar DDL automaticamente nem alterar bancos existentes.
- Sem integração frontend neste incremento, sem exclusão, empréstimos, autenticação, auditoria ou comandos de hardware.
- Serviço MySQL80 encontrado em execução; falta configuração local de acesso próprio do TMS para validar esquema/persistência. Senhas não devem ser enviadas na conversa.

## Integração local aprovada

- Proxy de mesma origem estritamente local; sem liberação genérica de CORS ou exposição do banco ao navegador.
- Interface sem login simulado até implementação de autenticação real.
- Sem disponibilidade de empréstimos inferida da quantidade inicial e sem movimentos/histórico fictícios.
- Offline restrito ao shell; nenhuma fila de comandos, cadastros ou respostas da API em cache.
