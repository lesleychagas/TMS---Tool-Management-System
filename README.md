# TMS — Tool Management System

Sistema de gerenciamento de ferramentas, estoque e acesso a gavetas e armários.

## Situação atual

Etapas documentais e ambiente PlatformIO preparados. API Node.js e MySQL integrados ao PWA local: cadastro, consulta e edição de gavetas; cadastro e consulta de itens. Conexão real com MySQL 8.0.46 validada e permanência dos dados confirmada pelo usuário. Nenhum hardware foi acionado.

## Abrir o sistema

### Recuperar senha de uma conta existente

Pare todas as instâncias da API (Ctrl+C no terminal correspondente). Na raiz do projeto, execute em um terminal PowerShell interativo:

```powershell
& "C:\Program Files\nodejs\node.exe" --env-file=backend/.env backend/scripts/reset-password.js lesle
```

Digite a nova senha de 12–128 caracteres e confirme; os caracteres não aparecem. Não envie a senha na conversa nem a coloque no comando. A recuperação preserva perfil, ativação e cadastros; não cria conta, não exige migração e registra auditoria transacional. Só conclui com o evento salvo. A porta configurada da API precisa estar livre e fica reservada durante a recuperação. O acesso ao terminal e à configuração privada do banco é a autoridade desse procedimento local; não há recuperação pública por HTTP.

Depois da mensagem de sucesso, inicie novamente os dois servidores, cada um em um terminal na raiz:

```powershell
& "C:\Program Files\nodejs\node.exe" --env-file=backend/.env backend/src/server.js
```

```powershell
& "C:\Program Files\nodejs\node.exe" pwa/server.cjs
```

Se o PWA já estiver rodando, não inicie outra cópia. Acesse http://127.0.0.1:4173 e use a nova senha. Reiniciar a API encerra todas as sessões e limpa o limite temporário de tentativas. Se houver outras instâncias em portas diferentes, pare-as também antes da recuperação. Conta desativada continua desativada.

### Inicialização normal

Com Node.js e as dependências do backend instalados, abra dois terminais na raiz.

Terminal 1 — API com a configuração local já preenchida:

```powershell
cd backend
npm.cmd start
```

Terminal 2 — interface e proxy local:

```powershell
node pwa/server.cjs
```

Acesse http://127.0.0.1:4173. A interface abre diretamente, sem login simulado; autenticação será implementada em etapa própria. Ambos os serviços escutam apenas em loopback. Encerre com `Ctrl+C`. Reinicie servidores antigos para carregar o novo proxy.

O PWA usa `/api/v1` na mesma origem; o proxy encaminha apenas para a API local em 3001, valida Host/Origin e não publica arquivos privados. Credenciais ficam exclusivamente no backend.

## Funcionalidades

- Dashboard com contagens reais, situação administrativa das gavetas e controlador desconectado.
- Busca e filtros de gavetas; cadastro e edição com validação de identificação/canal únicos.
- Consulta, busca e cadastro de itens com categoria, gaveta e quantidade inicial.
- Quantidade cadastrada não equivale à disponibilidade para empréstimos.
- Sem dados fictícios ou fallback silencioso se a API falhar. O botão Atualizar consulta o banco novamente.
- Retirada/devolução, autenticação e histórico auditável ainda indisponíveis. Nenhuma rota de controle de fechadura.

## Instalação e offline

Manifesto e ícones PNG de 192/512 pixels preparados para instalação pelo navegador compatível. Service worker mantém somente arquivos da interface em cache. Offline, o shell abre e informa indisponibilidade; cadastros e respostas da API nunca são armazenados no cache nem há fila de escritas. A instalação pelo diálogo do Windows ainda precisa de validação manual.

Para layout mobile, utilize o modo responsivo do navegador. Não foi liberado acesso por celular físico, rede ou publicação.

## Testes

```powershell
npm.cmd test --prefix backend
node --check pwa/app.js
node --check pwa/server.cjs
node --check pwa/sw.js
```

16 testes automatizados de API/proxy. Ver [histórico](docs/historico.md) para os testes de navegador e seus limites.

## Documentação

- [Diretrizes](AGENTS.md)
- [API e execução](backend/README.md)
- [Contrato HTTP](docs/api.md)
- [MySQL e esquema](database/README.md)
- [Firmware PlatformIO](firmware/README.md)
- [Arquitetura](docs/arquitetura.md)
- [Plano de desenvolvimento](docs/plano-desenvolvimento.md)
- [Decisões](docs/decisoes.md)
- [Histórico](docs/historico.md)
- [Prints do protótipo anterior](docs/apresentacao/README.md) — referência histórica; não representam todos os fluxos integrados atuais.

## Próxima etapa

Revisão pelo usuário dos cadastros integrados e instalação local. Depois, mediante aprovação, seguir a etapa mobile prevista no plano. Autenticação/auditoria e movimentações exigem incremento próprio; hardware permanece fora do escopo.
