# Catálogo de arquivos da raiz

## Português (Brasil)

| Arquivo | Finalidade |
|---|---|
| `.env.example` | Modelo das variáveis de ambiente; usar placeholders fictícios. |
| `.gitignore` | Exclusões de arquivos locais, temporários e gerados. |
| `AGENTS.md` | Instruções e limites para agentes e colaboradores. |
| `LOVABLE_HANDOFF.md` | Contexto e orientações para transferência de desenvolvimento. |
| `README.md`, `README.pt-BR.md`, `README.en.md` | Apresentação do projeto em português/inglês. |
| `SECURITY.md` | Política de segurança e reporte de vulnerabilidades. |
| `eslint.config.js` | Regras de lint JavaScript/TypeScript. |
| `index.html` | Documento HTML de entrada do frontend. |
| `package.json` | Scripts, dependências e versão do gerenciador declarada. |
| `pnpm-lock.yaml` | Resolução exata das dependências pnpm; deve permanecer sincronizado com o manifest. |
| `playwright.config.ts` | Configuração dos testes automatizados de navegador. |
| `render.yaml` | Blueprint declarativo de serviços no Render. |
| `vite.config.js` | Configuração do servidor e build Vite. |

## English

| File | Purpose |
|---|---|
| `.env.example` | Environment-variable template; use fictitious placeholders. |
| `.gitignore` | Excludes local, temporary, and generated files. |
| `AGENTS.md` | Instructions and boundaries for agents and contributors. |
| `LOVABLE_HANDOFF.md` | Development handoff context and guidance. |
| `README.md`, `README.pt-BR.md`, `README.en.md` | Project introduction in Portuguese/English. |
| `SECURITY.md` | Security policy and vulnerability reporting. |
| `eslint.config.js` | JavaScript/TypeScript lint rules. |
| `index.html` | Frontend HTML entry document. |
| `package.json` | Scripts, dependencies, and declared package manager version. |
| `pnpm-lock.yaml` | Exact pnpm dependency resolution; must remain synchronized with the manifest. |
| `playwright.config.ts` | Browser automation test configuration. |
| `render.yaml` | Declarative Render service blueprint. |
| `vite.config.js` | Vite development server and build configuration. |

## Segurança / Security

Nunca coloque valores reais em `.env.example`, não edite lockfiles manualmente para contornar falhas e revise comandos/variáveis antes de alterar configurações de deploy. Never place real values in `.env.example`, do not hand-edit lockfiles to bypass failures, and review commands/environment variables before changing deployment configuration.
