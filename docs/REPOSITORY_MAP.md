# Mapa da estrutura do repositório

## Visão geral
Aplicação de criação e análise de conteúdo para TikTok Shop.

## Diretórios e arquivos principais
- `src/`: frontend, componentes, hooks, serviços e dados de UI.
- `server/`: serviços backend e integração com provedores.
- `api/`: handlers por recurso de imagem, produto e vídeo.
- `public/`: assets estáticos.
- `scripts/`: automação, validação e utilitários.
- `tests/`, `e2e/`: testes unitários/integração e E2E.
- `docs/`: arquitetura, providers, custos, handoff, segurança e QA.
- `render.yaml`, `.github/workflows/`: deploy e CI.
- `pnpm-lock.yaml`, `package.json`, `vite.config.js`: dependências e build.

## Como navegar
1. Comece pelo README principal e escolha a versão em português ou inglês.
2. Leia os índices em [português](README.md) e [inglês](README.en.md).
3. Leia as [instruções para agentes e colaboradores](../AGENTS.md).
4. Antes de alterar código, consulte status, arquitetura, decisões e segurança.
5. Confirme os comandos no manifesto real antes de executar.

## Regras de manutenção
- Esta página descreve a árvore observada; não substitui manifests, código ou configuração de deploy.
- Um diretório pode conter submódulos independentes. Consulte READMEs e manifests antes de mover arquivos.
- Não remova arquivos com hash idêntico sem rastrear consumidores em imports, HTML, CSS, manifests, CI, Docker, deploy e runtime.
- Preserve migrations aplicadas, contratos públicos, fixtures sintéticas necessárias e arquivos exigidos por ferramentas.
- Atualize este mapa quando diretórios ou responsabilidades mudarem.

## Estado da auditoria
Mapa baseado na árvore recursiva da branch main em 2026-12-09. Nenhum código foi movido ou excluído por esta documentação.
