> Languages / Idiomas: [Português (Brasil)](README.pt-BR.md) · [English](README.en.md)

# Achados em 1 Min

Aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir um fluxo de criação com IA e aprovação humana.

## Fluxo atual

**Cadastrar produto → Catálogo de produtos → Estratégia → Criativos → Storyboard → Vídeo → Conteúdo → Resultados**

Produtos podem ser cadastrados por link ou manualmente. O cadastro manual permite enviar a imagem do produto. O catálogo salvo é persistido no navegador.

## Deploy

A aplicação roda como um único **Render Web Service**: o Node serve a API em `/api/*` e o build do Vite em `/`. O endpoint `/healthz` é usado como health check.

O arquivo `render.yaml` documenta a configuração de build e start para o serviço. Não há dependência de Netlify no runtime.

## Configuração

- `OPENAI_API_KEY` e `GEMINI_API_KEY` podem existir somente no ambiente do servidor.
- Credenciais cadastradas pela interface são armazenadas no backend com `PROVIDER_SECRET_KEY`.
- `PROVIDER_SECRET_DATA_DIR` define onde o arquivo criptografado de credenciais é gravado. Em Render, use um persistent disk se quiser manter esse arquivo entre deploys.
- `OPENAI_IMAGE_MODEL` e `GEMINI_VIDEO_MODEL` podem sobrescrever os modelos padrão quando suportado pelo adapter.

O provider de vídeo implementado é Gemini Interactions com `gemini-omni-1.1-flash`; Veo não está implementado neste contrato.

## Mock ou real

- `IMAGE_PROVIDER=mock` usa a prévia mock.
- `IMAGE_PROVIDER=openai` usa `/api/images/generate`.
- `VIDEO_PROVIDER=mock` usa a prévia mock.
- `VIDEO_PROVIDER=gemini` usa `/api/video/generate`.

Quando uma credencial real está cadastrada pelo backend, a API server-side pode selecionar automaticamente o provider correspondente.

## Endpoints

- `POST /api/images/generate`
- `POST /api/video/generate`
- `GET /api/video/status`
- `POST /api/product/import`
- `POST /api/discovery`
- `GET/POST/DELETE /api/providers`
- `POST /api/providers/test`

## Como testar

- Interface local: `pnpm dev`.
- Servidor local: `pnpm start`.
- Sem APIs externas: use os modos mock.
- Para geração real, configure as credenciais server-side e valide o provider antes de gerar.

Validações disponíveis no projeto:

```bash
pnpm test
pnpm lint
pnpm build
```

O modelo padrão da Image API é `gpt-image-2.5-sunburst`, definido no adapter central. A chave OpenAI não é lida pelo frontend.

## Estado do código

`src/main.jsx` monta `AppV04` como fluxo ativo. `src/App.jsx` é legado e não participa do runtime atual.

O catálogo de produtos não é preenchido automaticamente com oportunidades mock. O usuário cadastra os produtos que deseja trabalhar.

## Delivery gate

UI changes require automated validation and a real browser smoke test of the running application, including navigation, loading/error states and responsive behavior.


## QA local com Chromium

O fluxo de browser usa Playwright com Chromium real para validar o runtime local.

- `pnpm qa:chromium` — smoke desktop com Chromium.
- `pnpm qa:browser` — suite desktop + mobile.
- O QA sobe o runtime real via `pnpm dev` e não depende de screenshot ou mock visual.

Para mudanças de interface, o QA de Chromium deve ser executado junto com lint, testes e build.

## Documentação

Consulte o [índice em português](docs/README.md) ou o [índice em inglês](docs/README.en.md) para navegar por arquitetura, fluxo criativo, Radar, IA, provedores, custos, segurança e QA.

## Instruções de desenvolvimento

Antes de contribuir, leia o [AGENTS.md](AGENTS.md) e o [índice da documentação](docs/README.md). As instruções registram comandos de validação, limites de segurança e critérios para reorganizar arquivos sem quebrar o projeto.
