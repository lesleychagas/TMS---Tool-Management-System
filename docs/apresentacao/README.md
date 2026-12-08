# Apresentação do protótipo visual

## Prints

As capturas foram atualizadas após a revisão visual: sem banners acadêmicos, rótulos de demonstração ou “Administradora fictícia”. Os dados continuam de exemplo, com oito gavetas iniciais; a integração real ainda não existe.

| Arquivo | Conteúdo |
| --- | --- |
| [Login](01-login.png) | Entrada de demonstração |
| [Dashboard](02-dashboard.png) | Indicadores e visão do armário |
| [Gavetas](03-gavetas.png) | Oito espaços iniciais |
| [Cadastro](04-cadastro.png) | Formulário de cadastro |
| [Estoque](05-estoque.png) | Quantidade disponível e localização |
| [Movimentação](06-movimentacao.png) | Retirada e devolução simuladas |
| [Histórico](07-historico.png) | Eventos fictícios e ações da sessão |
| [Dashboard mobile](08-mobile-dashboard.png) | Recorte da janela de 390 × 844 CSS px |
| [Gavetas mobile](09-mobile-gavetas.png) | Recorte da janela de 390 × 844 CSS px |

As capturas desktop são páginas completas no navegador integrado. A infraestrutura reajusta a janela principal automaticamente, portanto não são comprovantes de resolução desktop fixa de 1366 × 768. As capturas mobile usam um iframe de teste com largura fixa de 390 px, sem mudar o código do produto. As dimensões em pixels dos PNGs podem diferir das dimensões CSS por escala da tela.

## Roteiro sugerido

1. Explicar o problema: localizar ferramentas e registrar sua utilização.
2. Clicar em **Entrar**, explicando oralmente que ainda não existe autenticação real nesta versão.
3. Mostrar dashboard, gavetas disponíveis, empréstimos e controlador desconectado.
4. Pesquisar uma gaveta e abrir os detalhes; o sensor permanece desconhecido.
5. Usar **Visualizar liberação** por 3 segundos, sem enviar comandos reais.
6. Cadastrar uma gaveta com canal único; demonstrar o erro usando canal repetido.
7. Consultar uma ferramenta e simular retirada/devolução de uma unidade.
8. Mostrar o histórico e o layout em largura de celular.
9. Encerrar com o trabalho futuro: PlatformIO, backend Node.js/MySQL e integração validada com ESP32.

## Explicação técnica curta

Protótipo frontend em HTML/CSS/JavaScript, sem bibliotecas externas. Dados ficam apenas na memória da página. O Node.js serve os arquivos localmente; não implementa regras de servidor nem acesso ao hardware. O layout usa cartões, busca e organização modular inspirados na referência [getcalc](https://www.getcalc.com.br), sem reutilizar marca ou conteúdo.
