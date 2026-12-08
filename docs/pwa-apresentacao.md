# PWA — escopo proposto para apresentação

**Status:** incremento visual aprovado e implementado. Consulte [prints e roteiro](apresentacao/README.md) e [verificações executadas](historico.md). O produto permanece protótipo frontend; instalação/offline não implementados.

## Objetivo

Produzir telas navegáveis e prints coerentes para o curso, antes da integração real. Usar HTML, CSS e JavaScript; não introduzir framework nesta proposta. Analisar a referência https://www.getcalc.com.br na próxima etapa para orientar a composição, sem pressupor layout e sem copiar marca ou conteúdo.

## Telas e roteiro de prints

| Tela | Conteúdo proposto | Print esperado |
| --- | --- | --- |
| Login | Identidade TMS, campos de acesso e entrada de demonstração explicitamente simulada | Acesso ao sistema |
| Dashboard | Resumo de itens, gavetas e empréstimos fictícios; controlador identificado como simulado | Visão geral desktop |
| Gavetas | Oito gavetas de demonstração, pesquisa e estados separados de disponibilidade e sensor | Controle de gavetas |
| Cadastro de gaveta | Nome, identificação, canal lógico e situação; erros visuais e bloqueio de canal duplicado no exemplo | Formulário de cadastro |
| Estoque / itens | Código, descrição, quantidade disponível e vínculo com gaveta | Consulta de ferramentas |
| Retirada / devolução | Jornada demonstrativa de usuário e item; liberação apenas animada e identificada como simulação | Fluxo de uso |
| Histórico | Usuário fictício, horário, ação e resultado simulado | Rastreabilidade |
| Layout mobile | Dashboard e gavetas em largura reduzida | Reutilização visual no celular |

Os campos e fluxos são proposta de interface, não modelo definitivo de banco. A relação entre quantidade de itens e localização precisa ser detalhada antes da persistência real.

## Critérios de aceitação

- Navegação funcional entre telas, sem integração com fechaduras, rede do controlador ou banco.
- Dados de exemplo; por solicitação posterior do usuário, removidos os avisos de demonstração e rótulos fictícios da interface. Manter informação contextual de controlador desconectado e ações locais sem acionamento real.
- Não apresentar login simulado como segurança implementada.
- Texto em português, contraste legível, foco de teclado, rótulos nos campos e estados sem depender só de cor.
- Conferir apresentação em 1366 × 768 e 390 × 844, incluindo rolagem e formulários.
- Distinguir estado físico desconhecido, abertura simulada e disponibilidade do item.
- Preparar prints de estados relevantes em `docs/apresentacao/`, sem dados pessoais reais.
- Documentar como abrir e demonstrar o protótipo; não declarar PWA instalável/offline antes de implementar e validar os requisitos correspondentes.

## Fora deste incremento

Autenticação real, persistência MySQL, API real, instalação mobile nativa, firmware, compra de componentes e qualquer energização de hardware.
