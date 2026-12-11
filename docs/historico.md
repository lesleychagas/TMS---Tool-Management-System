# Histórico de desenvolvimento

2026-12-10 — Diagnóstico: API/PWA parados; iniciados e verificados saúde MySQL e tela de login. Usuário relatou senha recusada e aprovou recuperação local. Implementado CLI com senha/confirmacão ocultas, scrypt existente, usuário existente obrigatório, UPDATE exclusivo de hash e auditoria user.password_reset_local (ator NULL) na mesma transação. Reserva porta da API; exige parar todas as instâncias para encerrar sessões antigas. Sem migração ou HTTP. Evento traduzido na interface; prompt compartilhado recebeu mensagem de cancelamento neutra. 53 testes passaram, cinco novos cobrindo cancelamento/validação, hash/auditoria, SQL/rollback simulado, porta ocupada e execução sem TTY. Não executada recuperação no banco real. Pendente usuário redefinir e validar login.

## 2026-12-03 — Etapa 1: planejamento e estrutura

- Lidas as instruções completas de AGENTS.md em UTF-8.
- Identificados README vazio e diretórios preexistentes backend, desktop, docs, firmware, hardware e mobile; preservados.
- Criados documentação de arquitetura, plano, escopo visual, decisões e este registro; atualizado README.
- Organizada estrutura adicional para PWA, banco, testes e prints, sem código de aplicação ou configuração de hardware.
- Registrados riscos: I/Os insuficientes para sensores junto às 64 saídas, saída retida no expansor, dimensionamento elétrico pendente e distinção entre comando e estado físico.
- AGENTS.md preservado: não houve mudança nas regras ou arquitetura acordada.

### Verificações

- Inventário de arquivos e leitura das instruções realizados.
- Revisão documental de coerência com as 14 etapas originais.
- Verificação de existência das pastas e de destinos dos links Markdown locais realizada após a criação.
- Git não encontrado no PATH; não foi possível consultar status/versionamento por comando. Nenhuma instalação realizada.
- Testes automatizados, compilação PlatformIO e execução de frontend/backend não se aplicam: ainda não há implementação.
- Nenhum upload, acesso ao controlador ou teste elétrico executado. Referência visual externa ainda não inspecionada.

### Próximo passo

Aguardar aprovação do protótipo visual do PWA, conforme [plano](plano-desenvolvimento.md). Não iniciar backend, firmware ou telas antes dessa aprovação.

## 2026-12-03 — Protótipo visual aprovado e implementado

- Usuário aprovou avançar para o incremento visual da etapa 4.
- Criados frontend HTML/CSS/JavaScript, ícone próprio TMS e servidor estático Node.js sem dependências, limitado a loopback.
- Implementados login simulado, dashboard, gavetas, cadastro, estoque, retirada/devolução e histórico em memória.
- Interface inspirada na organização em cartões e busca da referência getcalc, inspecionada no navegador; sem cópia de marca e sem publicação.
- Criada tarefa do VS Code e instruções de execução. A ferramenta automática de criação de tarefa retornou “No invocation context”; configuração adicionada diretamente. Execução verificada pelo terminal.
- Salvas nove capturas e roteiro em [apresentação](apresentacao/README.md).
- Sem manifesto/service worker nesta fase: não declarado como PWA instalável ou offline.

### Verificações executadas

- `node --check` no JavaScript da interface e no servidor: sem erro de sintaxe.
- Requisição HTTP local à página inicial: status 200.
- Navegação via navegador integrado: login e seis áreas internas abertas.
- Oito gavetas iniciais; busca por “medição” retornou uma; filtro de manutenção retornou uma.
- Cadastro com canal repetido bloqueado; canal único criou nona gaveta apenas em memória.
- Busca de ferramenta por “paquímetro” retornou um item.
- Retirada e devolução atualizaram empréstimos e histórico; devolução sem empréstimo e movimentação em manutenção bloqueadas.
- Pulso visual encerrou após 3 segundos mantendo estado físico desconhecido.
- Layout mobile verificado em iframe de 390 × 844 CSS px nas seis áreas, sem transbordamento horizontal da página (tabelas e navegação possuem rolagem própria). Não é teste em aparelho físico.
- Tentativa de fixar viewport da janela principal não persistiu na infraestrutura; não afirmar validação exata de 1366 × 768. Desktop conferido na janela disponível e por capturas.
- Nenhum backend de negócio, MySQL, firmware, teste elétrico ou comunicação com ESP32 implementado.

### Próximo passo proposto

Revisão visual pelo usuário para apresentação. Depois de aprovado o visual, seguir para etapa 2 (PlatformIO), solicitando modelo exato da placa antes de configurar board ou pinagem. Não avançar sem aprovação.

## Revisão visual aprovada — limpeza da interface e início da etapa 2

- Usuário aprovou o visual, autorizou a próxima etapa e solicitou remoção dos textos acadêmicos e rótulos fictícios.
- Removidos banner de demonstração, cartão lateral de evolução, rodapé acadêmico, “Administradora fictícia” e qualificadores semelhantes em login, estoque, cadastro, movimentações e histórico.
- Mantidas informações operacionais: controlador desconectado, sensor desconhecido e ação local sem acionamento de fechadura. Não foi implementada autenticação, persistência ou comunicação real.
- Atualizados os nove prints em [apresentação](apresentacao/README.md) e as instruções de entrada.
- Etapa 2 iniciada: encontrada extensão PlatformIO IDE 3.3.4 e verificado Core 6.2.0 pelo executável local.
- Preparadas pastas de firmware, referência comentada de configuração e [instruções do ambiente](../firmware/README.md). Sem instalar pacotes, criar configuração ativa, escolher placa/framework ou fazer upload.
- Solicitado modelo exato do ESP32 para concluir configuração e compilação. Essa informação continua pendente.

### Verificações desta revisão

- Sintaxe JavaScript validada com `node --check`.
- Login e seis áreas abertas no navegador; verificação do texto visível confirmou ausência dos rótulos removidos.
- Capturas desktop atualizadas e layout mobile verificado em iframe de 390 × 844 CSS px, sem transbordamento horizontal da página.
- Retirada e devolução locais revalidadas após renomear botões, com atualização dos empréstimos; controlador apresentado como desconectado.
- PlatformIO `--version` executado com sucesso. Compilação não executada porque o modelo da placa ainda não foi identificado.
- Servidor local já estava ativo na porta 4173; reutilizado após tentativa retornar porta ocupada, sem encerrar processo preexistente. A ferramenta de tarefa do VS Code retornou “No invocation context”.
- Nenhum hardware foi acessado ou energizado.

### Próximo passo

Receber a identificação da placa e concluir a etapa 2 já autorizada, com configuração específica e compilação sem upload. Não iniciar backend/etapa 3 sem aprovação posterior.

## Identificação do controlador — informação revisada

- Usuário corrigiu a identificação inicial ESP32-WROOM-32 para descrição ESP32-S3-WROOM-1 N16R8, USB Tipo-C e 38 pinos contados, com anúncio mencionando 44PIN.
- Consultado datasheet oficial Espressif: a variante N16R8 declarada corresponde a flash Quad SPI de 16 MB e PSRAM Octal SPI de 8 MB. Isso não comprova que a placa física seja essa variante.
- Atualizada documentação sem presumir placa de desenvolvimento, pinagem ou perfil PlatformIO.
- Verificação executada: conferência documental das características do módulo; sem compilação, upload ou teste elétrico.
- Próximo passo: identificar a placa por fotos legíveis de frente/verso ou link exato do produto para concluir a configuração já autorizada.

## Fotos recebidas — ambiente PlatformIO e compilação mínima concluídos

- Inspecionadas as duas fotos fornecidas na raiz, preservando os originais. A inscrição física é ESP32-WROOM-32, com placa de 38 pinos e conector USB-C; a informação anterior sobre S3 N16R8 foi descartada para esta placa.
- Fabricante/revisão da placa e capacidade de flash não identificados por medição. Usado `esp32dev` como perfil genérico somente para build; os 4 MB de flash são padrão do perfil, não constatação física.
- Criado `firmware/platformio.ini` com `platformio/espressif32@6.12.0`, framework Arduino e ambiente `tms_esp32`. Arduino escolhido pela simplicidade da primeira validação e futura bancada I2C, sem mudança da arquitetura de controle.
- Criado programa mínimo com setup vazio e loop com yield; sem configuração de GPIO, rede, serial, I2C ou acionamento de cargas na aplicação.
- Adicionada tarefa “TMS: compilar firmware ESP32” ao VS Code. A ferramenta de tarefas não tinha contexto de invocação; build executado pelo CLI.
- Download e instalação de pacotes na pasta de usuário do PlatformIO realizados por comando com permissão elevada. Nenhuma gravação na placa.

### Resultado e versões

- Comando: `platformio.exe run --project-dir firmware` a partir da raiz.
- Resultado: **SUCCESS**, código de saída 0, tempo reportado de 81,45 s (incluindo instalação).
- Core: 6.2.0; plataforma Espressif32: 6.12.0.
- Framework: `framework-arduinoespressif32@3.20017.241212+sha.dcc1105b` (linha Arduino-ESP32 2.0.17).
- Toolchain: `toolchain-xtensa-esp32@8.4.0+2021r2-patch5`.
- Ferramenta de imagem: `tool-esptoolpy@2.40900.250804` (esptool 4.9.0). Sua presença não significa execução de upload.
- RAM calculada: 21.032 / 327.680 bytes (6,4% do limite do perfil).
- Aplicação em flash: 233.289 / 1.310.720 bytes (17,8% da partição de aplicação do perfil).
- Gerados binário, ELF, bootloader e tabela de partições em `.pio/build/tms_esp32/`, ignorados no versionamento. Não foram registrados como entregáveis de hardware.
- JSON de tarefas e links Markdown locais conferidos.
- Nenhum upload, enumeração de porta serial, consulta de chip, teste de firmware na placa ou energização executados. Compilar não valida a memória física nem a segurança do estágio de potência.

### Próximo passo

Etapa 3 proposta: contrato de API, backend Node.js e preparação da persistência MySQL; aguardar aprovação do usuário antes de iniciar. Confirmar fabricante/revisão, flash real e circuito sem cargas antes de qualquer futura conexão/upload.

## Etapa 3 autorizada — API implementada e MySQL preparado

- Usuário aprovou explicitamente iniciar a API/backend e preparação MySQL.
- Implementada API HTTP nativa Node.js com cadastro, consulta e edição de gavetas; cadastro e consulta de itens; saúde; JSON e erros padronizados.
- Regras: IDs/canais 1–64, canal/código únicos, quantidades inteiras não negativas com limite, vínculo obrigatório de item a gaveta e rejeição de campos desconhecidos.
- Criados adaptador mysql2 com comandos parametrizados, esquema SQL InnoDB com UNIQUE/FK/CHECK e instruções de configuração local. Esquema não aplicado automaticamente.
- Criado repositório volátil apenas para opção explícita de testes; MySQL é o padrão e falhas não acionam fallback.
- API limitada ao loopback, sem CORS aberto ou autenticação. Sem comando de fechadura, empréstimos, edição de quantidade, auditoria ou integração do PWA.
- Driver instalado via npm com scripts desabilitados e lockfile. Primeira tentativa encontrou bloqueio de rede/permissão; repetição com permissão elevada concluiu. Driver resolvido: mysql2 3.26.1; Node.js 26.13.1 e npm 11.20.0.
- Serviço Windows MySQL80 encontrado em execução após busca inicial no PATH não localizar o cliente. Cliente localizado e verificado: MySQL Community 8.0.46 em `C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe`. Não confirma versão do servidor nem acesso às tabelas. Consulta adicional via CIM negada; desnecessária para a preparação, não repetida com elevação.

### Verificações executadas

- `npm.cmd test` no backend: **13 testes passaram, zero falhas**.
- Testes HTTP reais em porta efêmera com repositório em memória: cadastro/edição/consulta, id/canal duplicados, concorrência pelo mesmo canal, limites, JSON inválido, Content-Type, corpo grande, item sem gaveta, unicidade de código, rotas/métodos e origem web.
- Confirmado que erros não expõem senha/SQL e que o startup sem configuração de banco falha sem usar memória automaticamente.
- Teste isolado do adaptador verificou separação entre valores do usuário e instrução SQL; isso não é execução em banco real.
- Servidor de entrada iniciado em memória e consultado via HTTP: saúde ok, storage memory, hardwareConnected false e authenticationImplemented false; processo de teste encerrado.
- Verificada sintaxe dos arquivos de entrada e JSON das tarefas do VS Code.
- Ferramentas de tarefa/teste do VS Code sem contexto/controlador; usados CLI e test runner configurado.
- **Ainda não executados:** aplicação do esquema MySQL, integração com servidor real, teste de persistência após reiniciar API ou conectividade do PWA à API. Sem credenciais próprias configuradas; nenhum banco existente modificado.
- Firmware e hardware não alterados nesta etapa.

### Pendência e próxima etapa

Configurar localmente banco/usuário próprios e `.env` conforme [preparação MySQL](../database/README.md), sem enviar senha na conversa, para validar o adaptador e a persistência. A configuração está dentro da etapa 3 já autorizada. Após essa validação, propor integração do PWA na etapa 4 e aguardar aprovação antes de iniciá-la.

## 2026-12-04 — Retomada e validação transacional MySQL

- Retomado o contexto da etapa 3; configuração local de acesso já disponível, sem exibir credenciais.
- Serviço MySQL80 ativo; conexão e esquema esperado confirmados pelo adaptador. SELECT VERSION() confirmou servidor 8.0.46.
- Reexecutados os 13 testes da API: todos passaram.
- Validado no MySQL real: cadastro, consulta e edição de gaveta em canal livre, dentro de transação explícita. ROLLBACK executado e lista original conferida; nenhum registro de teste permaneceu.
- Esta validação não comprova persistência após COMMIT/reinício, nem cadastro de itens no MySQL real. Essas verificações continuam pendentes na etapa 3; registros anteriores descrevem o estado da entrega original.
- Nenhuma integração PWA, alteração de configuração do Codex ou operação de hardware realizada.

## 2026-12-04 — Etapa 4: integração local aprovada

Usuário confirmou informações presentes no banco e autorizou continuar. A interface agora usa API real via proxy de mesma origem, sem alterar arquitetura Node.js/MySQL/ESP32.

- Cadastro/consulta/edição de gavetas e cadastro/consulta de itens conectados ao contrato existente.
- Dados fictícios e login simulado removidos dos fluxos ativos. Sem autenticação real; acesso somente local. Movimentações e histórico ficam indisponíveis, sem produzir eventos ou disponibilidade fictícios.
- Quantidade exibida como estoque inicial cadastrado; situação de gaveta é administrativa, não sensor físico.
- Proxy loopback em 4173 para backend loopback em 3001; valida Host/Origin e rejeita contexto cross-site. Arquivos privados não são servidos. Nenhuma alteração no bloqueio de Origin da API direta.
- Manifesto, ícones 192/512 e service worker somente para shell. API nunca é cacheada; sem fila offline de escritas.
- Configuração do Codex e hardware não alterados.

### Verificações

- 16 testes automatizados passaram: 13 anteriores e três de integração HTTP do proxy (cadastros, duplicidade, host/origem, arquivos privados e API indisponível).
- Navegador conectado ao MySQL real: dashboard e consulta de estoque funcionando. Sem novos registros de teste no banco real.
- Instância isolada em memória nas portas 3002/4174: criação de gaveta e item, recarga, texto com caracteres HTML, busca sem resultado, erro de duplicidade e edição para manutenção verificados.
- Layout de formulário em viewport de 390px sem transbordamento horizontal.
- Offline no navegador: shell abriu e mostrou dados indisponíveis. Cache inspecionado sem respostas de API.
- Validação de sintaxe JavaScript executada. Regex HTML incompatível encontrada no teste e removida; backend continua validando o código.
- Instalação via diálogo do Windows e acesso por celular físico não testados. Prints anteriores são históricos.

### Próxima etapa

Revisar cadastros integrados e instalação local; aguardar aprovação antes da etapa mobile ou outro incremento. Sem autenticação, auditoria, movimentação real ou comando de hardware implementados automaticamente.

## 2026-12-04 — Adaptação mobile autorizada

- Usuário aprovou seguir pela etapa mobile, sem liberar acesso pela rede ou hardware.
- Mantido o mesmo PWA HTML/CSS/JavaScript e a arquitetura existente. Não foi criado aplicativo nativo; validação física e instalação Android/iOS continuam pendentes.
- Estoque apresentado como cartões até 700 px, mantendo tabela no desktop e rótulos por campo. Controles de toque com mínimo de 44 px, campos numéricos com inputmode, quebra de textos, formulários e diálogo adaptados.
- Navegação indica página atual e direciona foco ao título ao mudar de tela. Cache do shell atualizado para v2; nenhuma resposta de API adicionada ao cache.
- Navegador: cadastro de gaveta e item em 320 px, usando API em memória explícita em 3002 e proxy em 4174; nenhum registro gravado no MySQL.
- Cinco telas (dashboard, gavetas, cadastro de gaveta, estoque e cadastro de item) verificadas em 320, 390, 700, 768 e 1366 px: 25 combinações sem transbordamento horizontal da página. Estoque em cartões até 700 px e tabela nas demais larguras.
- Sintaxe de app.js e sw.js validada. Suíte de API/proxy: 16 testes passaram na retomada; reexecutada após os ajustes para verificar regressões.
- Próximo passo: revisão do usuário e validação física pendente. Proposta de próximo incremento: etapa 6 (autenticação, autorização e auditoria), aguardando aprovação. Sem alterações de rede, firmware ou hardware.

## 2026-12-04 — Etapa 6 autorizada: autenticação, autorização e auditoria

- Usuário aprovou iniciar esta etapa. Mantidas arquitetura e restrição de loopback; nenhuma operação de hardware, empréstimo ou devolução.
- Login real no PWA, saída e recuperação de sessão ao recarregar. Cookie HttpOnly/SameSite=Strict, token aleatório, hash de sessão no processo, expiração absoluta de 8h, CSRF por sessão e limitação de tentativas/concorrência. Reiniciar API invalida sessões. Sem armazenamento web de tokens/senhas.
- Perfis admin (cadastros e auditoria) e viewer (somente consulta), protegidos na API; ações restritas ocultadas e rotas de formulário bloqueadas na interface para viewer.
- Senhas com scrypt/salt aleatório, sem senha padrão. CLI local para criar conta com senha e confirmação ocultas; nenhuma conta criada no MySQL. Sem recuperação de senha ou gestão de contas via HTTP.
- Criada migração aditiva 002, verificação de tabelas no startup e executor explícito que não reaplica esquema inicial nem apaga tabelas parciais. Tentativa no MySQL real recusada por falta de CREATE; consulta confirmou zero tabelas de autenticação/auditoria. Nenhuma alteração DDL ou de cadastros realizada. Solicitada execução administrativa no Workbench, sem compartilhar credenciais.
- Eventos de login/falha/saída, tentativa de escrita negada por perfil, criação de usuário e criação/edição de cadastros. Cadastro e auditoria usam a mesma conexão/transação; rollback na falha. Histórico dos últimos 100 eventos, em português na interface. Sem senhas, tokens ou corpos completos nos eventos. Sem promessa de imutabilidade externa.
- Proxy passa Cookie/Set-Cookie e CSRF, mantendo Host/Origin e arquivos privados bloqueados. Cache do shell v4; API/autenticação continuam fora do cache. Corrigida ativação de atualizações do service worker e busca offline restrita ao cache da versão ativa, após encontrar versão antiga da interface no teste. Adicionado .gitignore para configuração privada, dependências e build.

### Verificações

- `npm.cmd test --prefix backend`: **25 testes passaram, zero falhas** (16 adaptados para sessão real e 9 novos de autenticação/auditoria).
- Verificados 401 para leitura/escrita anônimas, credenciais incorretas/usuário inexistente com mesma mensagem, cookie, ausência de senha/hash nas respostas, CSRF inválido/ausente, perfil de consulta, expiração, rotação de sessão, logout, usuário desativado, limite de tentativas e reset da janela.
- Hash com salt exclusivo e limites de senha; criação/edição e item com ator/recurso correto. Falha simulada de auditoria desfaz alteração de cadastro. MySQL com conexão simulada verificou mesma conexão, rollback/release sem commit; não equivale a teste transacional no banco real.
- Navegador com API em memória 3002/proxy 4174: erro de senha, login, cadastro de gaveta, evento no histórico, recarga autenticada, logout, login viewer, botões ocultos e URL direta de cadastro bloqueada. Cookie HttpOnly não apareceu em document.cookie.
- Dashboard/estoque/histórico em 320, 390 e 1366 px sem transbordamento horizontal da página. Rótulos em português conferidos após recarga. Sintaxe verificada para app/proxy/service worker e CLIs.
- Cache inspecionado após atualização: apenas tms-shell-v4 com oito recursos estáticos, sem API/auth/dados. Com proxy encerrado, recarga abriu o shell em cache e tela de login com API indisponível, sem formulários de cadastro/dados autenticados. Simulação de offline via ferramenta apresentou execução pendente; o fallback foi comprovado desligando o servidor, não por validação de rede física. Navegador restaurado online; servidores isolados encerrados ao final.
- **Pendentes:** migração real, criação pessoal de usuário, login/eventos e commit/reinício no MySQL; interação do CLI com senha real no terminal do usuário; instalação/celular físico. Não afirmar etapa 6 concluída antes dessas validações.

### Próximo passo dentro da etapa autorizada

Aplicar migração 002 no Workbench com conta administrativa e criar conta pessoal conforme [procedimento](../database/README.md). Depois validar ativação e persistência nesta mesma etapa, sem iniciar outra etapa automaticamente. Não pedir novas aprovações de escopo para essa conclusão, nem solicitar senha na conversa.

## 2026-12-04 — Diagnóstico da criação de conta sem mensagem

- Usuário executou a migração: health do adaptador confirmou as quatro tabelas acessíveis. SELECT COUNT confirmou users vazia; nenhum evento de criação de conta presente na primeira conferência.
- Comando npm reproduzido em terminal PowerShell interativo: exibiu pedido de senha e confirmação. Teste com senha fictícia curta terminou com erro explícito de tamanho, sem inserir usuário. Não foi reproduzida ausência total de saída; solicitado ao usuário informar em qual janela executou o comando.
- Identificado caso de robustez: readline encerrado durante uma pergunta deixava a Promise sem resposta. Extraído prompt de senha com rejeição explícita no fechamento e cancelamento, mantendo caracteres ocultos.
- Adicionadas mensagens de início/conexão antes de solicitar a senha. Senhas reais não foram lidas, solicitadas na conversa ou armazenadas.
- 28 testes passaram: 25 anteriores mais encerramento da entrada, duas respostas sem eco e rejeição do CLI sem terminal interativo. Ajustado caminho absoluto do script no teste após a primeira execução detectar erro de caminho no próprio teste.
- CLI atualizado conferido no terminal até o pedido de senha; Ctrl+C retornou erro claro de entrada encerrada. Consulta posterior confirmou zero usuários. Nenhuma conta ou registro de diagnóstico persistiu no banco.
- Próximo passo: usuário criar sua conta no Terminal PowerShell, não no editor SQL; depois validar login e persistência dos eventos nesta mesma etapa. Não repetir a migração já aplicada, nem avançar de etapa.

## 2026-12-04 — Conta pessoal criada e serviços preparados

- Usuário confirmou sucesso do CLI: conta lesle criada como admin. Nenhuma senha compartilhada com o agente.
- Consulta independente ao MySQL confirmou conta id 1, perfil admin, active 1 e evento user.create referenciando users/1. Isso confirma persistência após o comando em conexão posterior, sem ler hash de senha.
- Iniciados backend MySQL em 3001 e proxy/PWA em 4173, ambos loopback. Ferramenta de tarefas sem contexto; usado executável Node pelo caminho completo no CLI.
- Saúde por HTTP/proxy: 200, storage mysql, authenticationImplemented true, hardwareConnected false. GET drawers e auth/me sem sessão: 401. Navegador abriu a tela de login em 4173, substituindo a instância antiga de testes 4174.
- Sem novos dados de teste, contas, login em nome do usuário ou comandos de hardware. Suíte anterior de 28 testes permanece válida; nenhuma mudança de código neste marco.
- Próximo passo dentro da etapa 6: usuário efetuar login com sua senha e confirmar dashboard/histórico. Não recriar conta nem reaplicar SQL, não avançar de etapa automaticamente.

## 2026-12-04 — Etapa 6 encerrada após confirmação do usuário

- Usuário confirmou que login pessoal, Visão geral e Histórico abriram normalmente.
- Consulta independente ao MySQL confirmou um evento auth.login associado à conta lesle, persistido após a operação. Criação da conta e evento user.create já haviam sido confirmados em conexão posterior.
- Concluído o escopo de autenticação local, perfis admin/viewer e auditoria descrito no contrato. Os 28 testes anteriormente executados continuam como resultado automatizado; não foram repetidos nesta confirmação sem mudança de código.
- Somente consultas e atualização documental nesta retomada; nenhuma senha/hash consultado, conta criada ou dado alterado. Sem comando de hardware.
- Limites preservados: atomicidade cadastro/auditoria validada por testes isolados e conexão MySQL simulada, não por novo cadastro de teste real; sessão expira em 8h e não persiste ao reiniciar; sem gestão remota de contas/MFA, celular físico ou instalação validada.
- Próxima etapa prevista: etapa 7, validação I2C em bancada. Aguardar aprovação e confirmação dos componentes, especialmente MCP23017 ainda não adquirido conforme instruções. Não conectar/upload/energizar hardware automaticamente, nem antecipar movimentações.

## 2026-12-05 — Retirada e devolução somente no software

- Usuário informou falta dos componentes de bancada e aprovou antecipar controle de empréstimos/devoluções sem acionar fechaduras. Etapa I2C adiada; arquitetura preservada.
- Novas tabelas loans/loan_returns via migração 003 aditiva. Solicitada aplicação administrativa sem elevar permissões da API; consulta posterior confirmou as duas tabelas presentes e acessíveis.
- API com inventário contábil, empréstimos, retirada própria e devolução parcial/total pelo responsável. Viewer permanece somente leitura. Contador returned_quantity limitado ao retirado; estoque total em items não é alterado.
- Bloqueio do item em transação READ COMMITTED serializa operações do mesmo saldo; retirada verifica manutenção. Recibo, contador e auditoria na mesma conexão/transação. UUID v4 identifica reenvio idempotente; repetição não cria outro registro/evento.
- Tela Retirada e devolução integrada, estoque com total/emprestado/disponível e dashboard com saldo contábil. Mensagens deixam explícito que operação é manual e não confirma abertura/sensor. Resultado incerto mantém corpo/chave em memória e exige Tentar novamente, sem reenvio automático/fila offline.
- Login e cadastros continuam funcionando sem migração; saúde movementsReady false e indisponibilidade explícita nas rotas novas. Cache shell v5 inclui loans.js, nunca respostas de API ou credenciais.

### Verificações

- 37 testes passaram, zero falhas: 28 anteriores mais 9 de movimentação. Cobertura de parcial/completa, limites, campos forjados, saldo insuficiente, retiradas/devoluções concorrentes, reenvio, permissão/CSRF/responsável, manutenção e rollback de ambos os movimentos quando auditoria falha. Conexão MySQL simulada conferiu isolamento/ordem de lock e rollback/release.
- MySQL real: test:mysql-loans criou item próprio em transação, retirou, devolveu parcial/total, verificou saldos, limites, recibos, data de conclusão e repetição da mesma chave; rollback executado e ausência do item temporário confirmada. Nenhum cadastro de teste permaneceu; AUTO_INCREMENT pode ter consumido números. Não houve COMMIT de empréstimo de teste, teste de concorrência MySQL entre duas conexões ou confirmação de persistência de movimento legítimo após reiniciar.
- Navegador em memória isolada 3002/4174: retirada de 3 de estoque 4, parcial 1, saldo recalculado, devolução final e recarga. Perfil viewer viu empréstimos sem formulários de escrita.
- Resposta de POST deliberadamente descartada após route.fetch concluir gravação; interface bloqueou novos formulários, reenvio com mesma chave recuperou sucesso e manteve total de dois empréstimos/dois eventos de retirada, sem duplicação.
- Movimentações/estoque/dashboard verificados em 320, 390, 768 e 1366 px: 12 combinações sem transbordamento horizontal da página. Cache inspecionado: somente nove recursos estáticos da versão v5.
- Sintaxe JavaScript validada. API/proxy de produção iniciados em loopback 3001/4173, com MySQL real e tela de login aberta. Instâncias antigas da sessão anterior já não estavam acessíveis; nenhum processo alheio encerrado.

### Próximo passo

Revisão do usuário na versão integrada com seu login e uma movimentação manual legítima; conferir saldo, recibo e histórico. Não criar movimentos em seu nome automaticamente ou antecipar outro incremento. Sem hardware, upload, energização, compras ou exposição pela rede.

## 2026-12-05 — Movimentações aprovadas pelo usuário

- Usuário respondeu “ok, tudo certo, vamos a proxima etapa”, confirmando a revisão do incremento de retirada/devolução integrado.
- Encerrado esse escopo com os limites de validação já registrados; não foi presumida nova verificação de persistência após reinício.
- Hardware continua adiado por falta de componentes. Próximo incremento de software não estava definido: apresentada escolha entre gestão de usuários/permissões (recomendada), relatórios e instalação/validação do PWA no Windows. Aguardar definição do escopo para iniciar implementação.
- Apenas documentação atualizada neste marco. Sem novos testes (nenhuma mudança de código), movimentos ou hardware.

## 2026-12-05 — Gestão de usuários pela interface

- Usuário autorizou continuar pela recomendação de gestão de contas após aprovar movimentações. Mantidos arquitetura, perfis existentes e restrição ao loopback; sem nova migração.
- API GET/POST users e PUT users/:id, admin obrigatório e CSRF nas escritas. DTOs só id/username/role/active; listagem não lê hash. Criação com senha 12–128 e salt/hash scrypt; sem reset/exclusão/renomeação/cadastro público.
- Perfil/ativação de outras contas, proteção de próprio admin e existência de admin ativo. Usuários bloqueados em ordem para serializar administração; autor revalidado dentro da transação. Formulário envia expectedRole/expectedActive para rejeitar estado desatualizado.
- Conta com empréstimos pendentes não pode ser desativada ou virar viewer antes de devolver. Retirada/devolução passou a confirmar e manter lock compartilhado no autor antes do item para compatibilizar restrição de acesso e novos empréstimos.
- Mudanças de acesso e eventos específicos na mesma transação. Após commit, sessões do alvo revogadas; reativação não revive cookie antigo. Perfil original verificado e geração de acesso bloqueia login em andamento que ultrapasse revogação. Sem push para apagar tela já aberta; próxima requisição aplica bloqueio.
- Memória de testes reverte contas e eventos próprios quando auditoria falha, sem apagar evento de login alheio concorrente.
- PWA com menu Usuários só para admin, criação com confirmação de senha e edição de perfil/situação por cartão. Senhas limpas após tentativa, sem cache/armazenamento web. Novo recurso users.js no shell v6; API fora do cache.

### Verificações

- 48 testes passaram, zero falhas: 37 existentes e 11 novos. Cobertura de dados/CSRF/perfis, respostas sem senha/hash, normalização/unicidade, revogação/reativação, login em andamento, formulário desatualizado, mudanças concorrentes, empréstimos pendentes e rollback de criação/alteração com falha de auditoria.
- Teste MySQL de empréstimos ajustado para conferir lock compartilhado do autor antes do item. Teste de duas mudanças administrativas concorrentes aceita 401 por revogação ou 403 por revalidação transacional, mantendo exatamente um sucesso e ao menos um admin ativo.
- test:mysql-users passou no MySQL real, criando conta própria e verificando perfil/ativação/eventos/proteção própria; sempre ROLLBACK e ausência da conta confirmada. Nenhuma conta real alterada. AUTO_INCREMENT pode consumir números.
- test:mysql-loans passou novamente com rollback; nenhum item de teste permaneceu. Não houve COMMIT de contas de teste, persistência de alteração real após reinício ou teste de concorrência entre duas conexões MySQL.
- Navegador isolado 3002/4174: confirmação divergente, criação, promoção/desativação, reativação/demissão a consulta e eventos em português. Conta criada conseguiu entrar como viewer, sem menu e com URL de Usuários bloqueada. Seletores do teste corrigidos para badge versus option e nome do link com ícone no desktop; não eram falhas do produto.
- Tela em 320, 390, 768 e 1366 px sem transbordamento horizontal. Cache apenas tms-shell-v6, sem API. Código/sintaxe conferidos.

### Próximo passo

Disponibilizar e revisar com o usuário o menu Usuários integrado, usando conta administrativa existente. Não criar contas legítimas de teste ou alterar acessos automaticamente. Relatórios/instalação do PWA permanecem propostas de próximo incremento após revisão. Sem hardware, upload ou energização.

### Disponibilização integrada

- Iniciados API MySQL em 3001 e proxy/PWA em 4173; portas antigas de produção estavam indisponíveis, sem processo alheio encerrado. Tela de login aberta em /#usuarios para revisão pessoal.
- Saúde HTTP 200, storage mysql, movementsReady true, hardwareConnected false; users.js servido com 200 e /api/v1/users anônimo retorna 401.
- Instâncias isoladas de teste encerradas. Serviços de produção mantidos em execução para revisão. Mensagem genérica de duplicidade atualizada para incluir usuário.
- Não é necessário executar SQL ou recriar conta. Próxima ação: entrar com a conta administrativa existente e revisar o menu Usuários; outro incremento não iniciado.

## 2026-12-05 — Gestão de usuários aprovada e pausa para desligar

- Usuário confirmou “Ok, funcionou” e pediu salvar informações para continuar amanhã. Revisão da gestão de usuários concluída; não pedir aprovação/revisão novamente desse incremento.
- Criado docs/retomada.md com entregas, aprovações, comandos pelo caminho completo do Node, conta pessoal existente sem senha, migrações já aplicadas, testes/limites, hardware adiado e próximo escopo ainda não escolhido. AGENTS.md aponta para o resumo no início da próxima sessão.
- Atualizados README/plano/documentação de usuários com aprovação e pausa. Próxima proposta: relatórios de estoque/empréstimos ou instalação/validação do PWA, sem iniciar automaticamente.
- Tentativa de encerrar apenas as instâncias gerenciadas anteriores constatou que já estavam indisponíveis. Verificação HTTP das portas 3001, 4173, 3002 e 4174 confirmou ausência de servidores acessíveis. Nenhum processo alheio ou serviço MySQL encerrado.
- Somente documentação e checagem de portas neste encerramento; suíte de 48 testes já aprovada não repetida. Sem alterações de banco, conta, hardware ou credenciais. Contexto salvo localmente, sem alegação de backup remoto/commit.
