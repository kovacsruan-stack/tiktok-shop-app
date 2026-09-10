# ACHADOS EM 1 MIN — HANDOFF

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite de descoberta de produtos e decisão criativa com aprovação humana antes de gerar assets.

## Estado atual

| Módulo | Estado | Natureza |
|---|---|---|
| Radar | 🟢 funcional | MOCK/MANUAL |
| Product Domain | 🟢 funcional | determinístico |
| Creative Intelligence | 🟢 funcional | determinístico |
| Creative Director | 🟢 funcional | recomendação local |
| Creative Score | 🟢 funcional | determinístico |
| Campaign Score | 🟢 funcional | determinístico |
| Quality Gate | 🟢 funcional | determinístico |
| Prompt Engine | 🟢 funcional | local |
| Storyboard | 🟢 funcional | local |
| Video Director | 🟢 funcional | local |
| OpenAI Images | 🟡 preparado | REAL no backend, mock disponível |
| Gemini/Interactions | 🟡 preparado | não validado end-to-end; último teste 429 |
| Veo | 🔴 não implementado | não substituir Gemini por nome de modelo |
| Campaign Builder | 🟡 parcial | builder local, workspace dedicado pendente |
| Learning Engine | 🟡 parcial | localStorage |
| Content Library | 🟢 funcional | localStorage |
| Creative Memory | 🔴 não implementado | hipóteses ainda não são memória persistente |
| Analytics | 🟡 parcial | métricas manuais |
| A/B Testing | 🟡 estrutural | variante inicial, sem comparação completa |
| Campaign Workspace | 🔴 não implementado | conteúdo salvo existe |

## Branch

`radar-discovery`. `main` não deve ser alterada diretamente.

## Versão

V0.9 técnica.

## O que funciona

Radar, análise, scores, três estratégias, Quality Gate, conceitos, aprovação humana, storyboard, copy local, Campaign Builder e Content Library.

## O que é mock

Catálogo de produtos, descoberta de mercado, provider de imagem em modo mock, provider de vídeo em modo mock e métricas não conectadas a plataforma externa.

## O que foi validado

`pnpm test`, `pnpm lint`, `pnpm build` e `git diff --check` devem ser executados antes do commit. Testes automatizados não usam rede.

## O que não foi validado

Veo real, V1 real e V2 real. O último teste externo do provider de vídeo Gemini retornou HTTP 429 por quota/rate limit.

## Integrações

OpenAI Images usa backend em `server/mediaHandlers.js` e rota `api/images/generate.js`. O provider de vídeo atualmente implementado é Gemini Interactions, não Veo.

## Bloqueios

Quota/rate limit do Gemini. Veo exigiria um adapter e contrato próprios; não é seguro trocar somente o model id na implementação Interactions existente.

## Arquivos principais

- `src/AppV04.jsx`: fluxo ativo.
- `src/services/imageProvider.js`: provider de imagem.
- `src/services/videoProvider.js`: provider de vídeo e polling.
- `server/mediaHandlers.js`: fronteira server-side.
- `src/data/videoDirector.js`: storyboard/direção.
- `src/services/promptEngine.js`: prompt final.
- `tests/`: testes determinísticos.

## Decisões importantes

Ver [DECISIONS.md](DECISIONS.md). API keys ficam apenas no backend. Mock permanece disponível. Produto selecionado e storyboard são contratos de fluxo.

## Riscos

O arquivo legado `src/App.jsx` não é montado por `src/main.jsx`, mas deve continuar sujeito às mesmas regras do fluxo ativo. O `.env` local contém secrets fora do Git e deve ser rotacionado por incidente anterior de exposição em terminal.

## Próxima tarefa

Implementar um adapter de Veo separado, somente após confirmar o contrato oficial desejado, ou manter Gemini e validar quota real.

## Como validar

```bash
pnpm test
pnpm lint
pnpm build
git diff --check
```

## Regras para o próximo agente

Ler este documento, `HANDOFF.md`, `ARCHITECTURE.md`, `PRODUCT_FLOW.md` e `DECISIONS.md` antes de alterar. Não executar APIs externas sem solicitação explícita. Nunca imprimir secrets.

## NEXT ACTION

Resolver a decisão de provider de vídeo: validar quota Gemini ou especificar e implementar um adapter Veo separado.
