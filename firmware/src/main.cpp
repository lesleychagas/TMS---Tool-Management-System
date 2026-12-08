#include <Arduino.h>

// Etapa 2: validar apenas a compilação do ambiente.
// Não configurar GPIOs, serial, rede, I2C ou saídas de potência.
void setup()
{
}

void loop()
{
    // Cede execução ao escalonador. Ainda não existe lógica de acionamento.
    yield();
}
