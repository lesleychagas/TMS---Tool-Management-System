# Ambiente ESP32 — PlatformIO / VS Code

## Identificação pelas fotos

A inscrição visível no módulo é **ESP32-WROOM-32**, não ESP32-S3. A placa fotografada possui 38 pinos e conector USB-C. Fabricante/revisão exatos não estão identificados. A descrição comercial S3 N16R8 não corresponde à inscrição fotografada e não será usada.

Fotos de referência preservadas na raiz:

- [Frente](../WhatsApp%20Image%202026-12-03%20at%2023.39.30%20%281%29.jpeg).
- [Verso](../WhatsApp%20Image%202026-12-03%20at%2023.39.30.jpeg).

O perfil genérico `esp32dev` é usado **somente como base de compilação**, não como comprovação de fabricante, flash física ou pinagem. O perfil padrão usa flash de 4 MB; essa capacidade ainda não foi medida na placa. Não habilitamos PSRAM e não aplicamos as capacidades N16R8 do anúncio.

## Configuração criada

- Extensão PlatformIO IDE 3.3.4 e PlatformIO Core 6.2.0 encontrados.
- [platformio.ini](platformio.ini): plataforma `platformio/espressif32@6.12.0`, board `esp32dev`, ambiente `tms_esp32`.
- Framework Arduino escolhido por simplificar a validação inicial e futura bancada com I2C, sem mudar a arquitetura ESP32/MCP23017. Recursos de segurança do firmware serão implementados nas etapas apropriadas, não são garantidos por essa escolha.
- Plataforma fixada em versão explícita e conhecida, não na branch master. As versões efetivamente instaladas serão registradas no histórico.
- [main.cpp](src/main.cpp): `setup()` vazio e `loop()` cedendo execução ao escalonador, sem configurar GPIO, UART, rede, I2C ou cargas na aplicação.
- Estrutura `include/`, `lib/` e `test/` reservada para etapas posteriores.
- [platformio.ini.example](platformio.ini.example) preservado como modelo comentado; a configuração ativa é a indicada acima.

A compilação valida o ambiente de desenvolvimento, não o funcionamento na placa. Bootloader e framework podem configurar periféricos internamente: este exemplo não é um mecanismo de segurança para cargas conectadas.

## Compilar sem conectar a placa

Na raiz do projeto, no PowerShell:

```powershell
& "$env:USERPROFILE/.platformio/penv/Scripts/platformio.exe" run --project-dir firmware
```

Ou use **Terminal → Executar Tarefa → TMS: compilar firmware ESP32**. Para o painel da extensão, abra a pasta de firmware como projeto PlatformIO e selecione **Build**. Não use **Upload**.

O CLI não estava no PATH do terminal comum; por isso, a tarefa usa o executável do ambiente da extensão. Não foi instalado outro Core.

A primeira compilação baixa plataforma, framework e ferramentas na pasta de usuário do PlatformIO. Os resultados de build ficam em `.pio/` e estão ignorados pelo versionamento.

## Limites desta etapa

**Resultado:** compilação concluída com sucesso no ambiente `tms_esp32`. RAM: 21.032 bytes; aplicação em flash: 233.289 bytes. Esses valores são estimativas do binário para o perfil escolhido, não medições na placa. Versões e procedimento registrados no [histórico](../docs/historico.md).

- Sem porta serial selecionada, upload, conexão com a placa ou consulta de chip/flash.
- Sem pinagem definida, testes de LED, I2C, MCP23017, MOSFET ou fechadura.
- Sem firmware funcional de controle, watchdog configurado, temporização de trava ou comunicação.
- Antes de upload futuro, confirmar placa conectada, memória e circuito sem cargas; a energização do hardware exige validação própria.
- A próxima etapa proposta é API/backend, somente após aprovação do usuário.

## Fontes oficiais

- [Perfil ESP32 Dev Module](https://docs.platformio.org/en/latest/boards/espressif32/esp32dev.html).
- [Manifesto da plataforma 6.12.0](https://github.com/platformio/platform-espressif32/blob/v6.12.0/platform.json).
- [PlatformIO no VS Code](https://docs.platformio.org/en/latest/integration/ide/vscode.html).
