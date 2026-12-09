# Achados em 1 Min

Aplicação web para organizar produtos e conduzir um fluxo assistido por IA de criação de conteúdo comercial, mantendo aprovação humana nas etapas relevantes.

## Fluxo do produto

Cadastro de produto → catálogo → estratégia → criativos → storyboard → vídeo → conteúdo → resultados.

O cadastro pode ser manual ou por link. O catálogo salvo é persistido no navegador.

## Tecnologias e arquitetura

- React e Vite no frontend.
- Node.js para servir a aplicação e a API.
- Endpoints server-side para importação de produtos e geração de imagens/vídeos.
- Adaptadores de provedores de IA, com modos mock para desenvolvimento.
- Playwright/Chromium para QA de interface.

O Render Web Service pode servir a API em `/api/*` e os arquivos compilados do frontend.

## Executar localmente

```bash
pnpm install
pnpm dev
```

Outros comandos disponíveis:

```bash
pnpm start
pnpm test
pnpm lint
pnpm build
pnpm qa:chromium
pnpm qa:browser
```

Use os modos mock para testar sem consumir APIs externas. Credenciais reais devem existir somente no ambiente do servidor, nunca no frontend ou no repositório.

## Segurança e limites

- Não inclua chaves de provedores, tokens ou credenciais em commits.
- Configure segredos por variáveis de ambiente no servidor.
- Revise custos e limites dos provedores antes de habilitar geração real.
- Conteúdo gerado por IA deve passar por revisão humana antes de publicação.

## Status

Projeto em desenvolvimento. Consulte o código e os testes do branch principal para confirmar quais fluxos estão disponíveis no momento. Um deploy configurado não equivale, por si só, a homologação ou prontidão para produção.

## Desenvolvimento assistido por IA (Vibecoding)

Este projeto é desenvolvido com Vibecoding, uma abordagem de desenvolvimento assistido por inteligência artificial. Ferramentas de IA apoiam exploração de soluções, implementação, refatoração, documentação e testes. Requisitos, decisões de arquitetura, revisão do código, validação técnica e responsabilidade pelo resultado permanecem sob condução humana. O uso de IA não substitui testes, revisão de segurança ou validação funcional.

## Idiomas

- [English](README.en.md)
- [Português (Brasil)](README.pt-BR.md)

## Documentação

Consulte o [índice em português](docs/README.md) ou o [índice em inglês](docs/README.en.md) para navegar por arquitetura, fluxo criativo, Radar, IA, provedores, custos, segurança e QA.
