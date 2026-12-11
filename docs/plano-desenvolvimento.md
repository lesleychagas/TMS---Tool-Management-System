# Plano de desenvolvimento

Marco de 10/12/2026: recuperação local por CLI autorizada e implementada, com senha oculta, reserva da porta para exigir API parada e auditoria transacional. Sem migração ou endpoint HTTP. 53 testes passaram; rollback SQL validado com conexão simulada. Nenhuma senha real alterada. Pendente execução pessoal e validação do login. Ver [procedimento](../README.md#recuperar-senha-de-uma-conta-existente). Não avançar outros incrementos ou hardware.

## Pausa de 05/12/2026 — pronto para retomada

Usuário confirmou que a gestão de usuários funcionou e pediu salvar o contexto antes de desligar. Incremento aprovado; revisão não está mais pendente. Ler [retomada](retomada.md) antes do próximo trabalho. Próximo incremento ainda não escolhido: propor relatórios ou validação da instalação do PWA e aguardar aprovação. Hardware segue adiado. Não reaplicar migrações, recriar conta ou repetir testes sem necessidade. Este marco substitui as pendências de revisão abaixo.

## Marco atual — 2026-12-05, gestão de usuários

Após aprovar movimentações, usuário autorizou seguir com a recomendação de gestão de usuários. Implementados criação de contas e mudança de perfil/ativação pela interface, restritas a admin/CSRF, sem migração nova. Próprio acesso protegido, mudanças concorrentes preservam admin ativo, usuário com empréstimos pendentes não perde escrita e formulário desatualizado não sobrescreve mudanças. Sessões revogadas após commit; auditoria atômica. 48 testes passaram; MySQL real validado com rollback sem manter contas/itens de teste. Ver [regras e limites](usuarios.md).

Próximo passo: revisão pelo usuário do menu Usuários na versão integrada. Não criar contas legítimas ou alterar acessos de terceiros automaticamente. Só propor o incremento seguinte após revisão; relatórios ou instalação/validação do PWA continuam opções. Hardware permanece adiado. Este marco substitui a escolha de próximo incremento ainda pendente nos registros abaixo.

## Marco atual — 2026-12-05, movimentações sem hardware

Bancada adiada por falta de componentes. Usuário aprovou antecipar retirada/devolução somente no software, sem alteração de arquitetura. Implementados empréstimos próprios de admin, consulta readonly para viewer, devolução parcial/completa, disponibilidade contábil, auditoria transacional e proteção de reenvio UUID. Migração 003 presente e teste MySQL real passou com rollback; 37 testes automatizados passaram. Navegador isolado verificou operação, resposta perdida com repetição sem duplicação e layout em quatro larguras. Ver [regras e limites](movimentacoes.md).

Usuário confirmou que o incremento integrado está correto e solicitou seguir. Movimentações manuais encerradas no escopo descrito; não afirmar teste de persistência após reinício além das verificações registradas. Hardware continua adiado. Próximo incremento de software ainda precisa ser escolhido: recomendada gestão de usuários pela interface; alternativas apresentadas foram relatórios e instalação/validação do PWA no Windows. Não iniciar escopo não definido, compras, hardware, upload ou energização. Este marco substitui pendências antigas de aprovação/revisão das movimentações abaixo.

## Etapa 6 concluída — confirmação do usuário

Usuário confirmou login pessoal, Visão geral e Histórico funcionando. SELECT independente confirmou auth.login persistido no MySQL, além da criação da conta já verificada. Encerrado o escopo de autenticação local, perfis e auditoria, com 28 testes passando; limites e verificações no [histórico](historico.md). Este marco substitui as pendências de ativação descritas abaixo. Não houve teste de cadastro auditado no banco real: atomicidade foi verificada em testes isolados/simulados.

Próxima etapa prevista: 7, validação I2C em bancada, somente após aprovação e confirmação de componentes disponíveis (MCP23017 ainda consta como não adquirido). Não realizar conexão/upload/energização automaticamente. Celular físico e instalação continuam pendentes; movimentações exigem incremento próprio.

### Marco mais recente — conta pessoal criada

Usuário concluiu criação da conta lesle. Consulta posterior em outra conexão confirmou admin ativo e evento user.create persistido. API em MySQL e proxy local iniciados; saúde 200, cadastros/me anônimos 401 e tela de login conferidos. Pendente somente validação pessoal do login e histórico para concluir esse marco da etapa 6; não solicitar senha na conversa ou recriar conta. Registros abaixo preservam pendências antigas e são substituídos por este marco.

### Atualização da ativação — diagnóstico do provisionamento

Migração 002 aplicada pelo usuário e confirmada em consulta real: tabelas acessíveis, zero usuários. Pendência atual é criar conta pessoal no terminal interativo e validar login/eventos, não executar novamente o SQL. CLI recebeu mensagens de progresso e tratamento explícito de entrada encerrada; 28 testes passaram. Nenhuma conta inserida pelos testes de diagnóstico. Esta atualização substitui a pendência de migração descrita no registro anterior.

## Marco atual — etapa 6 autorizada em 2026-12-04

Login, perfis admin/viewer, sessões locais, proteção CSRF e auditoria transacional implementados. 25 testes passaram, com validação de navegador em memória isolada. **Etapa ainda não concluída no MySQL real:** a conta da aplicação não tem CREATE e as tabelas users/audit_events não foram criadas. Solicitada aplicação administrativa da [migração 002](../database/002-auth-audit.sql); depois criar conta pessoal por CLI com senha oculta e validar login/eventos no banco real. Não pedir senha na conversa nem trocar backend para root. Nenhuma migração automática no startup. Não iniciar outra etapa; hardware, movimentações e exposição pela rede permanecem fora do escopo. Este marco substitui as indicações anteriores de autenticação aguardando aprovação.

## Marco mais recente — 2026-12-04, adaptação mobile

Etapa mobile autorizada pelo usuário e adaptação do mesmo PWA implementada. Verificadas cinco telas em cinco larguras (320–1366 px), com cadastro de gaveta/item em memória isolada e sem alterações no MySQL. Estoque em cartões em telas pequenas, alvos de toque ampliados e formulários ajustados. Instalação e uso em celular físico ainda não validados; rede permanece limitada ao loopback. Este marco substitui as indicações antigas de mobile aguardando início abaixo. Próximo incremento proposto: etapa 6, autenticação/autorização e auditoria, somente após aprovação. Não iniciar movimentações ou hardware. Detalhes no [histórico](historico.md).

## Prioridade proposta

**Atualização:** antecipação visual implementada e aprovada pelo usuário. Etapa 2 concluída no escopo de configuração do ambiente e compilação mínima: fotos mostram módulo ESP32-WROOM-32 e o build com perfil genérico `esp32dev` passou. Não houve upload ou validação física. Ver [ambiente ESP32](../firmware/README.md), [histórico](historico.md) e [apresentação](apresentacao/README.md). A tabela abaixo preserva a sequência originalmente proposta.

Concluir a etapa 1 e, mediante aprovação, antecipar somente o protótipo visual da etapa 4 para produzir prints do curso. Isso não antecipa integração real nem altera a arquitetura. Cada etapa termina com resultados, verificações, documentação atualizada e aprovação antes da seguinte.

| Ordem proposta | Etapa original | Entrega e critério de conclusão |
| --- | --- | --- |
| Atual | 1 | Estrutura, análise e documentação inicial; plano disponível para aprovação. |
| Próxima, se aprovada | 4 — parte visual | Protótipo PWA responsivo em HTML/CSS/JavaScript com dados fictícios, navegação e telas do roteiro; identificação visível de demonstração e nenhum acesso a hardware. Verificar desktop/mobile e preparar prints. |
| Depois | 2 | Identificar placa e configurar PlatformIO no VS Code; definir framework com justificativa, compilar projeto mínimo e documentar ambiente. Não gravar firmware nem energizar cargas sem validação. |
| Depois | 3 | Definir contrato API, modelo MySQL e backend Node.js; validar entradas, erros e persistência de gavetas/itens com testes isolados, sem travas. |
| Depois | 4 — integração | Integrar cadastro e consulta no PWA; cumprir instalação, manifesto, cache e indicação offline. Aprovar fluxos no Windows. |
| Depois | 5 | Adaptar e validar experiência mobile; decidir tecnologia do aplicativo e compartilhar identidade visual. |
| Depois | 6 | Implementar autenticação, autorização e eventos auditáveis; testar acesso negado e permissões. Exigida antes de liberações reais via rede. |
| Depois | 7 | Validar barramento I2C em bancada, endereços e falhas, sem fechaduras. |
| Depois | 8 | Validar MCP23017 adquirido, reset e inicialização desligada. |
| Depois | 9 | Acionar apenas LED de teste com circuito validado; conferir mapeamento. |
| Depois | 10 | Temporização não bloqueante de 3 s em carga de teste; verificar repetição, limite simultâneo, reset, watchdog e perda de comunicação. |
| Depois | 11 | Após validar componentes, fonte, proteções e tempo permitido, testar um MOSFET e uma fechadura com procedimento de bancada aprovado. |
| Depois | 12 | Integrar comunicação local com protocolo previamente aprovado, confirmação, expiração e prevenção de repetição; verificar perda de rede durante pulso. |
| Depois | 13 | Expandir progressivamente para 64 saídas; testar mapeamento e limite de simultaneidade, sem presumir acionamento de todas ao mesmo tempo. |
| Depois | 14 | Implementar leitura com interface elétrica aprovada; validar debounce, desconexão, estados desconhecidos e divergência entre comando e sensor. |

A definição da interface dos sensores e das proteções deve ocorrer antes das compras e testes reais, mesmo que sua implementação seja a última etapa. Protótipo visual e comunicação simulada não comprovam funcionamento elétrico.

## Marco atual

Visual aprovado e ambiente/compilação da etapa 2 concluídos, sem upload. Etapa 3 aprovada e implementada no escopo API/contrato/adaptador e preparação MySQL; 13 testes passaram, sem banco real. Serviço MySQL80 encontrado, mas esquema e persistência ainda dependem de configurar acesso próprio local e validar a aplicação SQL. Veja [API](api.md) e [procedimento MySQL](../database/README.md).

Concluir a validação MySQL dentro desta etapa, sem pedir nova aprovação de escopo. Depois, propor integração do PWA com cadastros reais na etapa 4, ainda aguardando aprovação. Não avançar para autenticação, movimentações reais ou hardware automaticamente.

## Atualização — integração local (2026-12-04)

Usuário confirmou dados presentes no MySQL e autorizou seguir. Etapa 4 integrada: PWA consulta API, cadastra/edita gavetas e cadastra/consulta itens. Manifesto, ícones e shell offline adicionados, sem cache da API ou escrita offline. Testes registrados no histórico; instalação Windows ainda depende de conferência manual. Próximo marco: revisão do usuário e aprovação da etapa mobile, sem antecipar autenticação, movimentações ou hardware.
