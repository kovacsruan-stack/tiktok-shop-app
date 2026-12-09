# Guia de diretórios / Repository directory guide

## Visão geral / Overview
Este guia descreve a finalidade dos diretórios observados na branch `main` e complementa o [mapa do repositório](REPOSITORY_MAP.md). A descrição não garante que todas as funções estejam habilitadas em produção. / This guide describes directories observed on `main` and complements the [repository map](REPOSITORY_MAP.md). Documentation does not imply production readiness.

| Diretório | Descrição (PT-BR) | Description (EN) |
|---|---|---|
| `.github/` | Workflows e suporte à colaboração no GitHub. | GitHub workflows and collaboration support. |
| `api/` | Handlers organizados por imagens, produtos e vídeos. | Resource handlers for images, products, and video. |
| `docs/` | Arquitetura, produto, provedores, segurança, QA e histórico de decisões. | Product, architecture, provider, security, QA, and decision documentation. |
| `e2e/` | Testes de navegador ponta a ponta com Playwright. | Playwright end-to-end browser tests. |
| `public/` | Arquivos estáticos e manifesto PWA públicos. | Public static assets and PWA manifest. |
| `scripts/` | Ferramentas de desenvolvimento, auditoria e manutenção; avaliar patches individualmente. | Development, audit, and maintenance utilities; review patches individually. |
| `server/` | Servidor Node.js, integrações, provedores e serviços de negócio. | Node.js server, integrations, providers, and business services. |
| `src/` | Interface React/Vite, componentes, hooks, serviços e estilos. | React/Vite UI, components, hooks, services, and styles. |
| `tests/` | Testes unitários e de integração com Vitest. | Vitest unit and integration tests. |

## Fronteiras internas importantes / Important internal boundaries
- `api/images/`, `api/product/`, `api/video/`: handlers por recurso; mantenha contratos consistentes com o servidor e o frontend.
- `src/components/`, `src/hooks/`, `src/services/`, `src/data/`: separação entre interface, hooks, acesso a serviços e dados de apresentação.
- `server/*Provider*`, `server/providerSecrets.js`: integrações com provedores e segredos server-side.
- `server/*.test.js`, `tests/`, `e2e/`: testes em diferentes níveis; não confundir testes unitários com validação completa de navegador.

## Regras de manutenção / Maintenance rules
1. Não colocar chaves de IA no frontend ou em arquivos versionados.
2. Usar mocks para testes que não precisam chamar serviços pagos.
3. Revisar scripts de patch antes de executá-los; alguns são específicos de migrações anteriores.
4. Manter validação de URL, controle de custo e tratamento de falhas de provedores.
5. Atualizar este guia quando a topologia mudar.
