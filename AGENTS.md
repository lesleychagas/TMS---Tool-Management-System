Para abrir, execute na raiz:
node pwa/server.cjs
Acesse http://127.0.0.1:4173.

## Retomada de sessão

Antes de continuar, leia [docs/retomada.md](docs/retomada.md) e o marco mais recente em [docs/plano-desenvolvimento.md](docs/plano-desenvolvimento.md). O resumo registra o estado aprovado, comandos de execução, testes, pendências e escopo ainda não autorizado. Não repetir migrações ou recriar contas existentes.

# TMS - Tool Management System

## Objetivo do projeto

Desenvolver um sistema de gerenciamento e controle de estoque, disponibilidade e utilização de itens ao usuário por meio liberação de fechaduras de armários e gavetas.

O sistema deverá possuir:

- Um PWA para rodar no navegador do Windows, use como base de template o site https://www.getcalc.com.br.
- Aplicativo mobile que utilize o mesmo template do PWA.
- Comunicação com controlador eletrônico.
- Controle individual de aproximadamente 8 portas.
- Capacidade inicial de expansão para 64 saídas.
- Monitoramento do estado das fechaduras.

## Hardware definido inicialmente

- 1 ESP32 como controlador principal.
- 4 expansores MCP23017 de 16 I/Os - Ainda não tenho e preciso comprar.
- 64 canais de saída.
- 64 MOSFETs canal N de nível lógico.
- 64 diodos de flyback.
- 64 resistores de gate.
- 64 resistores pull-down.
- Fonte de alimentação 12 V.
- Conversor DC-DC para alimentação da eletrônica.
- Bornes e conectores.
- LEDs indicadores.
- Proteções elétricas.
- Até 60 fechaduras eletromecânicas.

## Especificações das fechaduras

- Tensão: 12 VCC.
- Corrente nominal: 2 A.
- Potência nominal: 24 W.
- Desenergizada: permanece travada quando fechada.
- Energizada: libera a trava.
- Tempo de acionamento pretendido: 3 segundos.
- Possui interruptor de detecção de estado.
- Vida mecânica informada: 500.000 ciclos.
- Vida do eletroímã informada: 1.000.000 ciclos.

Produto de referência:
https://www.mercadolivre.com.br/zb-bloqueio-de-gaveta-trava-solenoide-dc-12v-controle/p/MLB2059418313

## Arquitetura eletrônica

ESP32
-> I2C
-> MCP23017 - Ainda não tenho e preciso comprar
-> MOSFET
-> Fechadura 12 V / 2 A

Distribuição prevista:

- MCP23017 #1: portas 01 a 16.
- MCP23017 #2: portas 17 a 32.
- MCP23017 #3: portas 33 a 48.
- MCP23017 #4: portas 49 a 64.

Endereços I2C sugeridos:

- 0x20
- 0x21
- 0x22
- 0x23

## Requisitos do firmware

- Acionar cada saída individualmente.
- Controlar o tempo de acionamento no ESP32.
- Utilizar temporização não bloqueante.
- Desligar automaticamente após 3 segundos.
- Inicializar todas as saídas desligadas.
- Evitar acionamentos involuntários.
- Implementar tratamento de falhas.
- Implementar watchdog.
- Validar os comandos recebidos.
- Permitir expansão futura.
- Limitar acionamentos simultâneos.
- Não depender da conexão de rede para desligar
  uma saída já acionada.

## Arquitetura de software proposta

Windows / Mobile
-> API / Backend
-> Rede local
-> Banco de Dados MySQL
-> NODE, Javascript, HTML e CSS para Frontend
-> ESP32
-> MCP23017
-> MOSFET
-> Fechadura

## Etapas de desenvolvimento propostas

1. Criar estrutura e documentação do projeto.
2. Configurar ambiente de desenvolvimento ESP32.
3. Desenvolver API e backend.
4. Desenvolver aplicativo Windows, com tela de login, cadastro de gaveta
5. Desenvolver aplicativo mobile.
6. Implementar autenticação e registros de eventos.
7. Testar comunicação I2C.
8. Testar MCP23017.
9. Acionar um LED como saída de teste.
10. Implementar temporização de 3 segundos.
11. Testar MOSFET e fechadura real.
12. Implementar comunicação de rede.
13. Implementar expansão para 64 saídas.
14. Implementar leitura dos sensores.

## Decisões pendentes

- Modelo exato do ESP32.
- Modelo dos MOSFETs.
- Dimensionamento da fonte.
- Quantidade de acionamentos simultâneos.
- Validação do tempo máximo de energização da trava.
- Protocolo de comunicação.
- Tecnologia do aplicativo Windows e mobile.
- Banco de dados.
- Comunicação Wi-Fi ou Ethernet.
- Circuito de leitura dos sensores.
- Expansores adicionais para entradas.

## Instruções para o Codex

- Responder em português do Brasil.
- Desenvolver o projeto por etapas.
- Explicar as decisões técnicas.
- Priorizar segurança e confiabilidade.
- Não alterar a arquitetura sem consultar o usuário.
- Não assumir especificações elétricas desconhecidas.
- Documentar as alterações realizadas.
- Manter esta e outras documentação atualizada.
- Informar quais testes foram executados.
- Informar a próxima etapa e não avançar sem aprovação.
- Não energizar hardware real sem validação prévia.
