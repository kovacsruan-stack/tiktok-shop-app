# Catálogo de arquivos da raiz / Root file catalog

| Arquivo | Finalidade (PT-BR) | Purpose (EN) |
|---|---|---|
| `.env.example` | Lista nomes de variáveis esperadas sem valores secretos. | Lists expected environment variable names without secret values. |
| `.gitignore` | Exclui dependências, saídas de build e arquivos locais do Git. | Excludes dependencies, build output, and local files from Git. |
| `AGENTS.md` | Regras e instruções para agentes e colaboradores. | Instructions and constraints for agents and contributors. |
| `LOVABLE_HANDOFF.md` | Contexto de handoff e decisões do fluxo de desenvolvimento. | Handoff context and development workflow notes. |
| `README.md` | Apresentação principal em português/inglês e entrada do projeto. | Main bilingual project introduction and entry point. |
| `README.pt-BR.md` | Apresentação em português brasileiro. | Brazilian Portuguese introduction. |
| `README.en.md` | Apresentação em inglês. | English introduction. |
| `SECURITY.md` | Política de segurança e reporte de vulnerabilidades. | Security policy and vulnerability reporting. |
| `eslint.config.js` | Regras de lint do JavaScript/JSX. | JavaScript/JSX lint rules. |
| `index.html` | Documento HTML de entrada do Vite. | Vite HTML entry document. |
| `package.json` | Scripts, dependências, versão e requisitos de runtime. | Scripts, dependencies, version, and runtime requirements. |
| `playwright.config.ts` | Configuração dos projetos e execução E2E do Playwright. | Playwright E2E project and execution configuration. |
| `pnpm-lock.yaml` | Resolução versionada das dependências pnpm; manter sincronizado com o manifesto. | Versioned pnpm dependency resolution; keep in sync with the manifest. |
| `render.yaml` | Configuração declarativa do serviço Render. | Declarative Render service configuration. |
| `vite.config.js` | Configuração de build e desenvolvimento Vite. | Vite development and build configuration. |

## Cuidados / Notes
Não armazene segredos em `.env.example`; use apenas placeholders fictícios. Não altere manualmente o lockfile para contornar erros de instalação. Confirme o ambiente e os comandos em `package.json` antes de executar. / Never store secrets in `.env.example`; use fictional placeholders only. Do not edit the lockfile manually to bypass install errors. Confirm commands and runtime requirements in `package.json` before execution.
