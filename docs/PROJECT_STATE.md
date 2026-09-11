# ACHADOS EM 1 MIN — ESTADO DO PROJETO

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir uma criação com IA com aprovação humana antes de avançar entre etapas.

## Regra de continuidade e registro

**Regra permanente solicitada pelo responsável pelo projeto em 11/09/2026:** toda alteração relevante feita no projeto deve ser registrada na documentação do próprio repositório, preservando o histórico. Cada mudança deve registrar, sempre que possível, data, objetivo, arquivos afetados, commit/deploy e próximos passos. O objetivo é permitir a retomada segura do projeto em outro chat sem depender do histórico da conversa atual.

Quando houver nova alteração relevante, atualizar este arquivo e/ou o changelog técnico sem apagar registros anteriores.

## Registro de mudanças recentes — 11/09/2026

### Correção de layout mobile — acesso e IA e custos

Foi identificada uma inconsistência visual em dispositivos móveis: conteúdo horizontalmente deslocado/cortado na tela de acesso e componentes da área **IA e custos** ocupando largura inadequada. A correção reforça o controle de largura do viewport, `box-sizing`, quebra de textos longos e comportamento responsivo dos cabeçalhos, cartões e tabelas.

**Arquivos afetados:**
- `src/mobile-responsive.css` — regras globais de contenção horizontal, `box-sizing` e ajustes específicos para telas pequenas.
- `src/auth.css` — tela de acesso com largura baseada no viewport, cartão limitado à largura disponível e campos sem overflow.

**Decisões:**
- Nenhuma funcionalidade foi removida.
- O cartão de acesso deve permanecer centralizado e totalmente visível em mobile.
- Textos longos devem quebrar em vez de criar largura horizontal.
- O botão de ação do cabeçalho deve ocupar a largura disponível em telas pequenas.
- A área de custos deve respeitar `min-width: 0` e não provocar overflow horizontal.

**Commits:**
- `f3459c7476742506803d5a616c1b27624eb3f260` — reforço geral da responsividade mobile.
- `241ca8696502d2b7f8c8707418e808c8d0a09552` — ajuste específico da tela de acesso.

**Deploy:** o Render iniciou deploy automático dos commits acima. A validação final deve confirmar o novo build como `live` antes de considerar a correção concluída.

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir uma criação com IA com aprovação humana antes de avançar entre etapas.

## Registro de mudanças recentes — 11/09/2026

### Decisão arquitetural — descoberta de produtos com OpenAI Web Search

**Decisão:** substituir o Bing RSS como mecanismo principal de descoberta por pesquisa via OpenAI Responses API + Web Search.

**Motivo:** a implementação atual baseada em Bing está apresentando mistura de fontes, imagens quebradas, resultados irrelevantes e comportamento inconsistente quando diferentes filtros são selecionados. A OpenAI Responses API possui Web Search nativo e permite restringir a pesquisa por `allowed_domains`, o que se encaixa melhor na necessidade de respeitar os filtros de TikTok Shop, Shopee, Mercado Livre e Web.

**Arquitetura pretendida:**
- OpenAI Web Search será o mecanismo principal de descoberta e pesquisa de produto.
- Para cada fonte selecionada, o backend definirá os domínios permitidos correspondentes.
- A resposta será estruturada em JSON via Structured Outputs, evitando depender de texto livre para montar cards.
- A IA deverá retornar nome, categoria, descrição, preço somente quando encontrado, URL real da página, imagem quando encontrada e evidências/fonte.
- Produtos sem URL verificável não devem ser apresentados como encontrados.
- A imagem retornada será tratada como candidata e validada antes de aparecer no card.
- O score comercial continuará sendo separado da descoberta: primeiro encontrar/verificar o produto, depois analisar potencial e score.
- O Bing poderá permanecer futuramente como fallback técnico, mas não será a fonte principal da experiência.

### Busca de produtos, imagens e fontes

- Identificado que a descoberta pública estava misturando fontes porque resultados do Bing RSS não eram revalidados adequadamente pelo domínio real da página.
- O parser de resultados de imagens do Bing foi preparado para trabalhar com `imageUrl`, `pageUrl` e `title`, permitindo usar a imagem como fallback quando a página do produto não fornece imagem.
- Foi adicionado fallback de pesquisa por IA quando a busca pública não retorna um produto utilizável.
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

## Registro de mudanças recentes — 11/09/2026 — Arquitetura central de IA

### Cérebro central de IA

Foi criada `server/aiBrain.js` como camada única de inteligência para evitar que cada funcionalidade implemente uma integração OpenAI diferente. A camada usa Responses API + Structured Outputs e permite escolher modelo por tarefa.

### Central de créditos, custos e USD

A carteira foi corrigida para que **saldo e créditos acompanhem o custo das APIs em dólar**, em vez de usar uma conversão fixa de reais que não representava o custo dos providers.

**Regra financeira interna atual:**
- **100 créditos = US$ 1,00**.
- **1 crédito = US$ 0,01**.
- Toda despesa registrada no `usageTracker` é registrada em USD.
- Quando há saldo interno suficiente, a despesa estimada da ação também é debitada da carteira em USD e em créditos.
- OpenAI e Google aparecem separadamente no gasto mensal.

**Referência cambial apenas para visualização:** `1 USD ≈ R$ 5,1149`, baseada na PTAX de venda de 10/09/2026. Essa taxa não define o custo das APIs e não deve ser tratada como taxa de pagamento atual.

**Preços de referência usados pelo sistema:**
- GPT-5.6 Luna: US$ 0,20 / 1M tokens de entrada e US$ 1,20 / 1M tokens de saída.
- Gemini/Veo: o preço depende do modelo e do tipo de uso; Veo 3.1 Fast, por exemplo, é cobrado por segundo de vídeo.
- Imagem: os valores do tracker são estimativas operacionais e não devem ser tratados como fatura oficial quando a tarifa do modelo for calculada por tokens/uso variável.

**Arquivos:**
- `src/services/creditWallet.js` — carteira interna em USD, créditos, ledger e conversão de referência.
- `src/services/usageTracker.js` — estimativa, registro por provider e débito da carteira quando houver saldo.
- `src/components/CreditCenter.jsx` — saldo, gasto OpenAI, gasto Google e créditos.
- `src/credit-center.css` — layout da carteira e gastos.
- `src/components/CostCenter.jsx` — central de custos e limites em USD.
- `docs/CREDITS_AND_BILLING.md` — arquitetura de créditos e billing.

**Importante:** o saldo mostrado pelo Achados continua sendo um saldo **interno**, não o saldo financeiro real das contas OpenAI ou Google. O aplicativo não deve afirmar que consegue consultar ou transferir automaticamente o dinheiro do billing dos providers.

**Dinheiro real:** a recarga financeira continua desabilitada até existir gateway de pagamento, confirmação server-side por webhook, proteção contra duplicidade/fraude, ledger persistente e autorização de consumo antes da chamada da API.

### Registro desta alteração — 11/09/2026

- `893acd02b7c8faec11db46afcbcdcb88534de0d4` — carteira passou a usar USD como unidade financeira.
- `55f553b380c5f8b9e2008b79201e926b98eeffbe` — despesas registradas passaram a debitar créditos conforme o custo estimado em USD quando houver saldo.
- `db008224620adc8377836b015fe07b284f136472` — interface passou a mostrar saldo em USD e gastos separados por OpenAI/Google.
- `377552e2027face4235140da3ae7247e72227143` — layout dos gastos em USD.
- `ada621bd0069f8ba1ff3327135b98f05f8a61a32` — central de custos passou a diferenciar gasto dos providers e limite interno.

## Registro de mudanças recentes — 11/09/2026 — Medição real e arquitetura alvo

### Uso real da OpenAI

`server/aiBrain.js` passou a preservar `input_tokens`, `output_tokens`, `total_tokens`, tokens em cache, `requestId` e modelo nas respostas da camada central. O cliente `src/services/aiBrain.js` usa esses valores para registrar o custo efetivamente observado da chamada, em vez de sempre usar a estimativa fixa de tokens.

Isso melhora a precisão do centro de custos, mas não substitui a reconciliação com o Usage Dashboard da OpenAI. A própria OpenAI informa que o uso pode ser consultado tanto no dashboard quanto nos campos de uso das respostas. citeturn0search6

### Google Video

`src/services/videoProvider.js` passou a registrar o consumo do Google Video após uma geração concluída, com duração, modelo, resolução e interaction ID. Como a tarifa final pode variar conforme modelo, resolução e áudio, esse registro permanece marcado como **estimado** até que o provider retorne informação de custo suficiente.

### Arquitetura consolidada

`docs/ARCHITECTURE.md` foi ampliado com o fluxo Produto → Verificação → Oportunidade → Modelo → Direção criativa → Visual → Quality Gate → Copy/Roteiro → Vídeo → Resultado → Aprendizado.

`docs/DATA_MODEL.md` define o modelo futuro para persistência server-side, incluindo produtos, modelos, projetos de conteúdo, assets, uso de API, ledger de créditos, resultados e aprendizados.

O Render documenta que o filesystem padrão dos serviços é efêmero e recomenda datastores como Postgres ou Key Value para dados persistentes. citeturn0search2turn0search4

**Commits desta etapa:**
- `1dfc22aa96e9529d9f57e43ab1cb3bdf0ba1e6b3` — uso real das respostas OpenAI.
- `83b87dee933495ffc6486194c35ed9c9e2ed60c8` — medição real no centro de custos.
- `8127ae23c6402a88fb5d7fbe8cf6bed047842c25` — consumo estimado do Google Video.
- `828ec2a3d7fff40770aa270912e64e27dbb99347` — arquitetura consolidada.
- `3f9adec7741c3032734b82ef99cb7cf3bbfcec59` — modelo de dados alvo.

**Próximos passos:** consolidar o fluxo de criação em um `ContentProject`, adicionar Quality Gate obrigatório antes do vídeo, migrar dados de negócio/ledger para persistência server-side e somente depois conectar pagamento real. A cobrança deve evoluir para reserva → execução → captura do custo real → ajuste/devolução.
