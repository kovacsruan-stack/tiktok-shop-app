# ACHADOS EM 1 MIN — ESTADO DO PROJETO

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir uma criação com IA com aprovação humana antes de avançar entre etapas.

## Regra de continuidade e registro

**Regra permanente solicitada pelo responsável pelo projeto em 11/09/2026:** toda alteração relevante feita no projeto deve ser registrada na documentação do próprio repositório, preservando o histórico. Cada mudança deve registrar, sempre que possível, data, objetivo, arquivos afetados, commit/deploy e próximos passos. O objetivo é permitir a retomada segura do projeto em outro chat sem depender do histórico da conversa atual.

Quando houver nova alteração relevante, atualizar este arquivo e/ou o changelog técnico sem apagar registros anteriores.

## Registro de mudanças recentes — 11/09/2026

### Decisão arquitetural — descoberta de produtos com OpenAI Web Search

**Decisão:** substituir o Bing RSS como mecanismo principal de descoberta por pesquisa via OpenAI Responses API + Web Search.

**Motivo:** a implementação atual baseada em Bing está apresentando mistura de fontes, imagens quebradas, resultados irrelevantes e comportamento inconsistente quando diferentes filtros são selecionados. A OpenAI Responses API possui Web Search nativo e permite restringir a pesquisa por `allowed_domains`, o que se encaixa melhor na necessidade de respeitar os filtros de TikTok Shop, Shopee, Mercado Livre e Web. citeturn1search0

**Arquitetura pretendida:**
- OpenAI Web Search será o mecanismo principal de descoberta e pesquisa de produto.
- Para cada fonte selecionada, o backend definirá os domínios permitidos correspondentes.
- A resposta será estruturada em JSON via Structured Outputs, evitando depender de texto livre para montar cards.
- A IA deverá retornar nome, categoria, descrição, preço somente quando encontrado, URL real da página, imagem quando encontrada e evidências/fonte.
- Produtos sem URL verificável não devem ser apresentados como encontrados.
- A imagem retornada será tratada como candidata e validada antes de aparecer no card.
- O score comercial continuará sendo separado da descoberta: primeiro encontrar/verificar o produto, depois analisar potencial e score.
- O Bing poderá permanecer futuramente como fallback técnico, mas não será a fonte principal da experiência.

**Fontes/domínios:** a documentação da OpenAI confirma que Web Search aceita `allowed_domains`, incluindo subdomínios dos domínios permitidos. citeturn1search0

**Modelo inicial:** `gpt-5.6-luna`, por ser o modelo de menor custo entre os modelos atuais da linha GPT-5.6 e possuir Web Search via Responses API. citeturn0search0

**Não fazer:** não misturar indiscriminadamente resultados de fontes diferentes. Se o usuário marcar somente uma fonte, o resultado deve respeitar essa fonte; se marcar várias, cada produto deve carregar a origem real identificada.

### Busca de produtos, imagens e fontes

- Identificado que a descoberta pública estava misturando fontes porque resultados do Bing RSS não eram revalidados adequadamente pelo domínio real da página.
- O parser de resultados de imagens do Bing foi preparado para trabalhar com `imageUrl`, `pageUrl` e `title`, permitindo usar a imagem como fallback quando a página do produto não fornece imagem.
- Foi adicionado fallback de pesquisa por IA quando a busca pública não retorna um produto utilizável.
- Com a nova decisão arquitetural, esses mecanismos passam a ser considerados compatibilidade/fallback até a validação da OpenAI Web Search.
- Mantida a distinção entre pesquisa pública e integração oficial do TikTok Shop; a busca pública não deve se apresentar como API oficial do TikTok.
- O problema observado pelo usuário em `saia rosa` com `Unexpected non-whitespace character after JSON at position 236` foi registrado como falha a ser eliminada/diagnosticada no fluxo de descoberta e resposta da API.

### Autenticação do painel

- Identificado que a versão publicada ainda utilizava `sessionStorage` para o token de acesso, causando nova solicitação ao perder a sessão do navegador.
- Foi preparada a correção para persistir o token de acesso no navegador e reutilizá-lo em novas visitas.
- A tela de acesso deve informar corretamente que o token é reutilizado no mesmo navegador e pode ser solicitado novamente após limpeza dos dados do site ou uso de outro dispositivo/navegador.

### IA de produtos e imagem

- `server/productAi.js` utiliza Structured Outputs e pesquisa web para análise de produto, com suporte a `input_image` para imagens enviadas ou URLs HTTPS de imagem.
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

**Observação de deploy:** o mecanismo de descoberta com OpenAI Web Search foi decidido e registrado, mas ainda não foi implementado/validado em produção neste registro.

## Registro de mudanças recentes — 11/09/2026 — Arquitetura central de IA

### Cérebro central de IA

Foi criada `server/aiBrain.js` como camada única de inteligência para evitar que cada funcionalidade implemente uma integração OpenAI diferente. A camada usa Responses API + Structured Outputs e permite escolher modelo por tarefa.

### Central de créditos e custos

Foi criada uma carteira interna de créditos para representar o consumo estimado das funcionalidades de IA sem confundir esse saldo interno com o billing real dos provedores.

**Regra inicial:** R$ 1,00 = 10 créditos. Exemplo: R$ 50,00 = 500 créditos.

**Arquivos:**
- `src/services/creditWallet.js` — carteira local e ledger de créditos.
- `src/components/CreditCenter.jsx` — interface de saldo e simulação de recarga.
- `src/credit-center.css` — estilos da central de créditos.
- `src/components/CostCenter.jsx` — exibe a central de créditos junto dos custos estimados.
- `docs/CREDITS_AND_BILLING.md` — documentação da arquitetura de créditos e billing.

**Correção de interface:** `src/main.jsx` passou a importar `./credit-center.css`, garantindo que a nova central de créditos receba seus estilos em produção.

**Importante:** o botão de adicionar saldo ainda não confirma uma compra nem cria créditos reais. Isso é intencional. Uma recarga financeira real precisa de gateway de pagamento, confirmação server-side por webhook, proteção contra duplicidade/fraude e armazenamento persistente do ledger. O saldo interno nunca deve ser apresentado como saldo financeiro da OpenAI ou Google.

**Billing dos provedores:** os créditos internos podem servir como controle de orçamento/consumo do produto, mas não são transferíveis diretamente para o billing da OpenAI ou Google apenas por meio de uma API key. O billing desses provedores continua separado.

**Próxima etapa para dinheiro real:** escolher um gateway de pagamento e uma camada de persistência server-side. Depois disso, a arquitetura será `pagamento confirmado → webhook idempotente → ledger persistente → créditos internos → autorização do uso de IA → registro do custo → consumo no provedor`.

### Registro desta alteração — 11/09/2026

- `40fee8929d7159b9f7c07cbc1be260e505d9b790` — `fix: carregar estilos da central de créditos`.
- Alteração feita diretamente na branch `main`.
- Próximo passo: validar build/deploy e, separadamente, escolher gateway + persistência antes de habilitar dinheiro real.
