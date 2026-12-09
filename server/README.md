# Servidor e serviços de backend / Server and backend services

## Português (Brasil)
Contém o servidor Node.js e módulos de backend da aplicação. A árvore inclui roteamento de provedores de IA, importação e análise de produtos, descoberta, geração de imagens/vídeos, gerenciamento de segredos dos provedores e testes associados.

O comando de inicialização documentado em `package.json` utiliza `server/imageServer.js`. Mantenha credenciais exclusivamente no ambiente do servidor ou no armazenamento criptografado previsto; nunca envie segredos ao bundle do frontend. Valide URLs externas, limites de uso, erros de provedores e operações repetidas.

## English
Contains the Node.js server and backend modules. The current tree includes AI provider routing, product import and analysis, discovery, image/video generation, provider-secret management, and related tests.

The startup command documented in `package.json` uses `server/imageServer.js`. Keep credentials exclusively in the server environment or the intended encrypted store; never expose secrets in the frontend bundle. Validate external URLs, usage limits, provider errors, and repeated operations.
