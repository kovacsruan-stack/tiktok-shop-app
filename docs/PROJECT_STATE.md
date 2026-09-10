# ACHADOS EM 1 MIN — ESTADO DO PROJETO

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir uma criação com IA com aprovação humana antes de avançar entre etapas.

## Estado atual

| Módulo | Estado | Natureza |
|---|---|---|
| Cadastro de produtos | 🟢 funcional | link/manual |
| Catálogo salvo | 🟢 funcional | localStorage |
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
| Gemini/Interactions | 🟡 preparado | não validado end-to-end |
| Veo | 🔴 não implementado | não substituir Gemini por nome de modelo |
| Campaign Builder | 🟡 parcial | builder local |
| Learning Engine | 🟡 parcial | localStorage |
| Content Library | 🟢 funcional | localStorage |
| Model Library | 🟢 funcional | localStorage |
| Analytics | 🟡 parcial | métricas manuais/simuladas |
| A/B Testing | 🟡 estrutural | comparação completa pendente |
| Campaign Workspace | 🟡 parcial | conteúdo salvo existe |

## Branch ativa

`main` é a branch ativa do projeto. O fluxo atual não depende da branch antiga `radar-discovery`.

## Versão

V0.9 técnica.

## Fluxo atual

**Cadastrar produto → Catálogo de produtos → Estratégia → Criativos → Storyboard → Vídeo → Conteúdo → Resultados**

A IA recomenda e gera partes do fluxo, mas a aprovação humana continua sendo o gate entre as etapas principais.

## Produtos

O catálogo não é mais preenchido automaticamente com oportunidades mock. O usuário adiciona produtos por link ou manualmente. O cadastro manual aceita imagem do produto e normaliza preços digitados com vírgula decimal. Produtos e alterações do catálogo são persistidos em `achados-em-1-min:imported-products` no localStorage.

A importação por URL tenta obter dados públicos. Quando a página está bloqueada ou incompleta, o produto parcial é encaminhado para complementação manual. CAPTCHA e URLs de desafio não devem ser tratados como imagens do produto.

A integração oficial de TikTok Shop permanece separada e não é requisito para o fluxo atual de cadastro.

## IA e credenciais

OpenAI e Google são configurados pela interface de integrações e as credenciais são armazenadas no backend usando `PROVIDER_SECRET_KEY`. O frontend não deve persistir API Keys reais.

OpenAI Images usa o adapter server-side com `gpt-image-2.5-sunburst` como modelo padrão. O provider de vídeo implementado continua sendo Gemini Interactions com `gemini-omni-1.1-flash`; Veo não é implementado por simples troca de model id.

## Mock

Mock continua disponível para validar a experiência sem depender de provider externo. O mock é uma estratégia de execução, não um catálogo automático de produtos.

## Validação

O repositório possui testes determinísticos em `tests/`. O pipeline agora possui GitHub Actions em `.github/workflows/ci.yml` executando instalação, lint, testes e build. A instalação usa `--no-frozen-lockfile` porque o lockfile ainda precisa ser regenerado em um ambiente com pnpm/dependências disponíveis.

## Arquitetura ativa

- `src/main.jsx`: entrada do aplicativo.
- `src/AppV04.jsx`: fluxo ativo principal.
- `src/components/ProductManager.jsx`: cadastro e catálogo de produtos.
- `src/components/SettingsPage.jsx`: configurações de projeto, IA e preferências.
- `src/services/productProvider.js`: leitura do catálogo salvo.
- `src/services/imageProvider.js`: provider de imagem.
- `src/services/videoProvider.js`: provider de vídeo.
- `server/mediaHandlers.js`: fronteira server-side de mídia.
- `server/providerSecrets.js`: armazenamento criptografado de credenciais.
- `netlify/functions/api.mjs`: API serverless de produção.

## Legado conhecido

A entrada antiga `src/App.jsx` foi removida porque não era montada por `src/main.jsx`. O componente `src/components/RadarDiscovery.jsx` e o dataset legado `src/data/discovery.js` também foram removidos. `src/AppV04.jsx` ainda contém internamente partes antigas do componente Radar e discovery para preservar compatibilidade, mas a experiência visível atual prioriza cadastro e catálogo salvo.

## Riscos atuais

1. `pnpm-lock.yaml` não registra atualmente `@netlify/blobs`, embora `package.json` o declare. O deploy e o CI estão configurados para não usar frozen lockfile, mas o lockfile deve ser regenerado em ambiente com dependências instaláveis.
2. O CI foi criado, mas ainda depende da execução do primeiro workflow para confirmar o resultado no GitHub.
3. A página de produção não pôde ser verificada diretamente pelo ambiente desta auditoria.
4. O cadastro de produto usa localStorage; ainda não existe catálogo persistente por usuário em banco.
5. A autenticação do provider confirma acesso à API, mas não garante que uma operação específica de geração esteja liberada por quota, billing ou verificação da organização.

## Próximas prioridades

1. Executar `pnpm install` para sincronizar `pnpm-lock.yaml` e depois `pnpm lint`, `pnpm test` e `pnpm build`.
2. Fazer teste end-to-end da geração de imagem real.
3. Fazer teste end-to-end do vídeo Gemini quando houver quota disponível.
4. Substituir gradualmente o código legado do Radar em `AppV04.jsx` por uma tela de Produtos dedicada, sem depender de CSS para esconder funcionalidades antigas.
5. Migrar catálogo e estado do workspace de localStorage para persistência real quando o produto estiver pronto para múltiplos usuários.
