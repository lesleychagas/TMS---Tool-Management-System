# Análise da arquitetura

## Base mantida

PWA no Windows, experiência mobile com identidade compartilhada, backend Node.js, JavaScript/HTML/CSS, MySQL proposto e controlador ESP32 com quatro MCP23017 para até 64 saídas. Protótipo inicial com aproximadamente oito portas e até 60 fechaduras previstas. A finalidade das quatro saídas excedentes ainda não foi definida.

O diagrama abaixo esclarece responsabilidades, sem substituir componentes da arquitetura original:

```mermaid
flowchart LR
  UI[PWA Windows / cliente mobile] --> API[API / backend Node.js]
  API --> DB[(MySQL proposto)]
  API <-->|Rede local; protocolo pendente| ESP[ESP32]
  ESP -->|I2C| MCP[4 MCP23017]
  MCP --> MOS[MOSFETs e proteções]
  MOS --> LOCK[Fechaduras 12 V]
  SENSOR[Sensores / interface a definir] --> ESP
```

O banco é acessado pelo backend, não é uma etapa em série entre frontend e ESP32. Node.js executa o backend; HTML, CSS e JavaScript compõem a interface. O cliente não deve acessar diretamente o banco nem comandar fechaduras sem autorização do servidor.

## Pontos de melhoria e validação

| Tema | Avaliação / recomendação ainda sujeita à aprovação |
| --- | --- |
| Entradas dos sensores | Quatro MCP23017 oferecem 64 I/Os ao todo. Usando todos como saída, não sobram entradas. Estudar expansores adicionais ou interface dedicada, sem compra ou definição automática. |
| Segurança no reset | O MCP23017 pode conservar uma saída ativa quando apenas o ESP32 reinicia. Watchdog e temporização de software não bastam para garantir desligamento nessas condições. Avaliar reset coordenado e corte independente por tempo máximo antes de testes reais. |
| Falha de I2C | Detectar timeout, NACK e expansor ausente; bloquear novos comandos e sinalizar falha. Se não for possível escrever OFF no expansor, uma proteção independente deve limitar a energização. |
| Inicialização | Manter gates em estado desligado com pull-downs; preparar latch OFF antes de habilitar os pinos como saída. Validar sequência de alimentação e reset de todos os componentes. |
| Fonte | Com os valores informados, corrente nominal das travas = 2 A × quantidade simultânea; potência = 24 W × quantidade simultânea. Não são valores finais de dimensionamento: faltam transientes, perdas, eletrônica, margem, cabos e regime permitido. |
| Estágio de potência | Selecionar MOSFET por RDS(on) garantido na tensão real de gate, dissipação e transientes, não apenas por tensão de limiar. Validar diodo, fusíveis, conectores, trilhas, aterramento e desacoplamento. Nenhum modelo definido. |
| I2C | Validar nível lógico, pull-ups, capacitância, comprimento de barramento e ruído das cargas. Não presumir tolerância a 5 V no ESP32. Endereços 0x20–0x23 dependem da configuração física dos pinos de endereço. |
| Sensores | Confirmar o que o contato detecta: porta, lingueta ou outro estado. Não apresentar “travada” ou “item presente” apenas a partir de um comando ou sensor sem essa capacidade. Prever debounce, estado desconhecido e atualização vencida. |
| Comandos | Prever identificador único, validade curta, validação de canal/duração, autorização e limite de simultaneidade no controlador. Uma repetição de rede não deve renovar pulso nem reabrir porta. Não repetir comando após reconexão. |
| Confirmações | Distinguir solicitado, aceito, saída acionada, saída desligada e leitura do sensor. Timeout não equivale a sucesso. Registrar falhas e correlação entre comando e evento. |
| PWA/offline | Permitir cache apenas do shell e recursos públicos apropriados. Dados operacionais exigem indicação de atualização; sem conexão, não liberar portas nem enfileirar liberações para sincronizar depois. |
| Autenticação | Simulação visual não é autenticação real. Na integração, controlar sessão, permissões, validação no backend e auditoria. Não colocar credenciais ou segredos no frontend. |
| Instalação PWA | Planejar manifesto, ícones e service worker; acesso por IP da rede normalmente exige HTTPS confiável para recursos PWA. A exceção de localhost não se aplica automaticamente aos celulares na rede. |
| Mobile | Interface responsiva reutilizável é recomendação inicial; não implica substituir o aplicativo mobile solicitado. Empacotamento ou aplicativo próprio permanecem pendentes. |

## Limites da análise

Os 3 segundos são uma intenção, não um tempo máximo certificado. Especificações da trava foram fornecidas pelo projeto, sem validação independente do fabricante. A referência visual https://www.getcalc.com.br foi registrada, mas ainda não foi inspecionada nesta etapa; nenhuma característica visual específica é assumida.

Atualização no incremento visual: referência getcalc inspecionada no navegador; busca em destaque e organização em cartões usadas como inspiração. Isso não altera as conclusões elétricas ou a arquitetura acima.

Nenhuma recomendação acima constitui aprovação para alterar hardware, protocolo, banco ou tecnologia mobile. Falhas elétricas e limites de energização devem ser validados antes de alimentar fechaduras reais.
