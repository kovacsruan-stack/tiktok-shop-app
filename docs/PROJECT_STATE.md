# ACHADOS EM 1 MIN — ESTADO DO PROJETO

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir uma criação com IA com aprovação humana antes de avançar entre etapas.

## Regra de continuidade e registro

**Regra permanente solicitada pelo responsável pelo projeto em 11/09/2026:** toda alteração relevante feita no projeto deve ser registrada na documentação do próprio repositório, preservando o histórico. Cada mudança deve registrar, sempre que possível, data, objetivo, arquivos afetados, commit/deploy e próximos passos. O objetivo é permitir a retomada segura do projeto em outro chat sem depender do histórico da conversa atual.

Quando houver nova alteração relevante, atualizar este arquivo e/ou o changelog técnico sem apagar registros anteriores.

## Registro de mudanças recentes — 11/09/2026

### Busca de produtos, imagens e fontes

- Identificado que a descoberta pública estava misturando fontes porque resultados do Bing RSS não eram revalidados adequadamente pelo domínio real da página.
- Corrigida a estratégia para tratar TikTok Shop, Shopee, Mercado Livre e Web como fontes distintas, com validação de domínio antes de aceitar o resultado.
- Corrigado o parser de resultados de imagens do Bing para trabalhar com `imageUrl`, `pageUrl` e `title`, permitindo usar a imagem como fallback quando a página do produto não fornece imagem.
- Adicionado fallback de pesquisa por IA quando a busca pública não retorna um produto utilizável.
- Mantida a distinção entre pesquisa pública e integração oficial do TikTok Shop; a busca pública não deve se apresentar como API oficial do TikTok.
- O problema observado pelo usuário em `saia rosa` com `Unexpected non-whitespace character after JSON at position 236` foi registrado como falha a ser eliminada/diagnosticada no fluxo de descoberta e resposta da API, evitando esconder a resposta real do servidor.

### Autenticação do painel

- Identificado que a versão publicada ainda utilizava `sessionStorage` para o token de acesso, causando nova solicitação ao perder a sessão do navegador.
- Foi preparada a correção para persistir o token no navegador e reutilizá-lo em novas visitas, mantendo o token fora do frontend como segredo de servidor.
- A tela de acesso deve informar corretamente que o token é reutilizado no mesmo navegador e pode ser solicitado novamente após limpeza dos dados do site ou uso de outro dispositivo/navegador.

### IA de produtos e imagem

- `server/productAi.js` já utiliza Structured Outputs e pesquisa web para análise de produto, com suporte a `input_image` para imagens enviadas ou URLs HTTPS de imagem.
- A análise por IA não deve inventar preço, vendas, avaliações, disponibilidade ou outros fatos sem evidência.
- `server/creativePlan.js` recebeu tratamento mais robusto de JSON e Structured Outputs para reduzir o erro de parsing observado durante a criação automática.
- A geração de imagem com referências deve priorizar o endpoint de edição da OpenAI com `gpt-image-2`, mantendo fallback controlado quando a operação com referência falhar.

### Estado visual observado pelo usuário

- A imagem do produto `Vestido preto Lifestyle` não estava aparecendo corretamente no catálogo.
- Alguns resultados de busca apresentavam ícone de imagem quebrada.
- Alguns cards exibiam descrições repetindo `Análise preliminar`.
- Os scores exibiam valores sintéticos/iguais em alguns resultados; a interface foi ajustada para preferir as dimensões reais de `opportunityScore` e evitar apresentar `50` como valor padrão quando não houver evidência.
- O layout dos resultados da busca precisa permanecer compacto e organizado, com imagem, nome, categoria, fonte, preço, score, descrição e ações claramente separados.

### Commits/deploys relacionados

- `311025f1691252889d51a1c3f986834d821db724` — correção dos controles de criação e score de produtos; deploy chegou a `live`.
- `56882cb585a501e72a526fb0d4bb6cf6aa888c71` — estabilização do acesso e descoberta real de fontes; deploy iniciado no Render.
- `8742bdedb710ac33024633713973756d88b04067` — registro/aplicação adicional das correções de descoberta e acesso; deploy iniciado automaticamente pelo Render.

**Observação de deploy:** no momento do último registro, o Render ainda estava processando o deploy mais recente. Não considerar a versão nova como validada em produção até o status ficar `live` e o fluxo ser testado no endereço do serviço.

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
| Video Director | 🟡 preparado | provider real ainda precisa validação end-to-end |
| OpenAI Images | 🟡 preparado | REAL no backend; mock apenas para desenvolvimento |
| Gemini/Interactions | 🟡 preparado | não validado end-to-end |
| Veo | 🔴 não implementado | não substituir Gemini por nome de modelo |
| Campaign Builder | 🟡 parcial | builder local |
| Learning Engine | 🟡 parcial | localStorage |
| Content Library | 🟢 funcional | localStorage |
| Model Library | 🟢 funcional | localStorage |
| Analytics | 🟡 parcial | métricas manuais/simuladas |
| A/B Testing | 🟡 estrutural | comparação completa pendente |
| Campaign Workspace | 🟡 parcial | conteúdo salvo existe |
| Descoberta pública por fonte | 🟡 em correção/validação | Bing + páginas públicas + IA |
| Autenticação do painel | 🟡 em correção/validação | token de acesso + backend |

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

A integração oficial de TikTok Shop permanece separada e não é requisito para o fluxo atual de cadastro. A descoberta pública deve validar a origem real do domínio e não deve atribuir um resultado a uma fonte diferente daquela selecionada.

## IA e credenciais

OpenAI e Google são configurados pela interface de integrações e as credenciais são armazenadas no backend usando `PROVIDER_SECRET_KEY`. O frontend não deve persistir API Keys reais.

OpenAI Images usa o adapter server-side com `gpt-image-2` como modelo padrão. O provider de vídeo implementado continua sendo Gemini Interactions com `gemini-omni-1.1-flash`; Veo não é implementado por simples troca de model id.

## Mock

Mock continua disponível para desenvolvimento/testes. Em produção, uma falha do provider real não deve ser convertida silenciosamente em uma imagem ou vídeo mock apresentado como resultado real.

## Validação

O repositório possui testes determinísticos em `tests/`. O pipeline possui GitHub Actions em `.github/workflows/ci.yml` executando instalação, lint, testes e build.

Na auditoria de 11/09/2026, o último workflow do commit `d164c094ed505c3a7f70137980543c33c8410c19` falhou no `lint` por três problemas: atribuição inútil em `server/genericProductImport.js`, nome de função `useProduct` acionando a regra de Hooks em `src/components/ProductManager.jsx` e `preserve-caught-error` em `src/services/imageProvider.js`. Testes e build desse workflow foram pulados por causa da falha do lint.

O Render, por outro lado, conseguiu compilar e colocar a aplicação no ar nos commits recentes.

## Arquitetura ativa

- `src/main.jsx`: entrada do aplicativo.
- `src/AppV04.jsx`: fluxo ativo principal.
- `src/components/ProductManager.jsx`: cadastro e catálogo de produtos.
- `src/components/SettingsPage.jsx`: configurações de projeto, IA e preferências.
- `src/services/productProvider.js`: leitura do catálogo salvo.
- `src/services/imageProvider.js`: provider de imagem.
- `src/services/videoProvider.js`: provider de vídeo.
- `server/mediaHandlers.js`: fronteira server-side de mídia.
- `server/productAi.js`: análise de produtos com OpenAI e pesquisa web.
- `server/publicDiscoveryFast.js`: descoberta pública por fontes e imagens.
- `server/creativePlan.js`: plano criativo estruturado por IA.
- `server/providerSecrets.js`: armazenamento criptografado de credenciais.
- `server/imageServer.js`: servidor HTTP, API e frontend no Render.

## Legado conhecido

A entrada antiga `src/App.jsx` foi removida porque não era montada por `src/main.jsx`. O componente `src/components/RadarDiscovery.jsx` e o dataset legado `src/data/discovery.js` também foram removidos. `src/AppV04.jsx` ainda contém internamente partes antigas do componente Radar e discovery para preservar compatibilidade, mas a experiência visível atual prioriza cadastro e catálogo salvo.

## Riscos atuais

1. O CI precisa ser mantido verde e validado após as últimas alterações.
2. O armazenamento de credenciais em `server/providerSecrets.js` usa arquivo local criptografado. O serviço Render atual está no plano Free e sem disco persistente; portanto, credenciais salvas pelo painel podem ser perdidas após reinício/redeploy.
3. As APIs de provider em `server/imageServer.js` agora possuem camada de autenticação por token de acesso, mas ainda precisam de validação end-to-end em produção.
4. O catálogo e o estado do workspace usam localStorage; ainda não existe persistência por usuário em banco.
5. A autenticação do provider confirma acesso à API, mas não garante que uma operação específica de geração esteja liberada por quota, billing ou política da conta.
6. A documentação antiga e o `.env.example` tinham referência ao modelo de imagem inexistente no adapter atual; ambos foram alinhados para `gpt-image-2`.
7. O repositório ainda contém documentação histórica de Lovable/Netlify que não representa o runtime atual do Render e deve ser tratada como legado, não como arquitetura ativa.
8. A descoberta pública depende de páginas acessíveis sem autenticação; TikTok Shop, Shopee e outros sites podem bloquear scraping, alterar HTML ou retornar páginas de desafio.
9. A validação de URLs de imagem/referência ainda precisa de endurecimento contra DNS rebinding antes de considerar o fluxo público seguro.

## Próximas prioridades

1. Confirmar que o deploy mais recente está `live`.
2. Testar o token: entrar uma vez, recarregar e abrir novamente sem nova solicitação.
3. Testar individualmente TikTok Shop, Shopee, Mercado Livre e Web com `saia rosa` e `vestido preto`.
4. Confirmar que cada resultado realmente pertence à fonte selecionada.
5. Confirmar imagem válida em todos os cards; quando a primeira imagem falhar, tentar os candidatos seguintes sem mostrar ícone quebrado.
6. Confirmar que scores ausentes aparecem como `—` em vez de valores sintéticos.
7. Confirmar que o erro JSON não volta no fluxo de descoberta nem no `Criar com IA`.
8. Testar o preenchimento de produto por imagem e a importação de links incompletos.
9. Testar geração real de imagem com produto/modelo de referência usando `gpt-image-2`, sem fallback mock silencioso.
10. Validar CI/lint/test/build depois das últimas alterações.
11. Manter este arquivo atualizado a cada alteração relevante para permitir continuidade em outro chat.
