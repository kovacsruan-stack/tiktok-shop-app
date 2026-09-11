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

Capacidades implementadas no backend:
1. Pesquisa e inteligência de produto com Web Search.
2. Creative Director com estratégia, formato, cenas, áudio, orçamento, hook e CTA.
3. Seleção automática do melhor modelo visual entre os modelos cadastrados.
4. Quality Gate visual com análise de imagem, fidelidade do produto, composição e clareza comercial.
5. Geração de copy, hook, CTA, hashtags e palavras-chave.
6. Roteiro de vídeo a partir do plano e da copy.
7. Análise de performance e próximos testes.
8. Copiloto operacional contextual.
9. Busca opcional em conhecimento interno via File Search quando `OPENAI_VECTOR_STORE_ID` estiver configurado.

### Endpoints protegidos adicionados

`server/imageServer.js` agora expõe, sob a mesma autenticação do painel:
- `/api/ai/product`
- `/api/ai/creative`
- `/api/ai/model`
- `/api/ai/quality`
- `/api/ai/copy`
- `/api/ai/video-script`
- `/api/ai/performance`
- `/api/ai/copilot`
- `/api/ai/knowledge`

`server/security.js` recebeu limites específicos por endpoint para evitar chamadas ilimitadas ao provider.

### Interface do copiloto

Foram adicionados:
- `src/services/aiBrain.js` — cliente frontend dos endpoints de inteligência.
- `src/components/AiCopilot.jsx` — interface de perguntas e ações sugeridas.
- `src/ai-copilot.css` — estilo isolado do copiloto.
- `src/main.jsx` — carregamento do estilo do copiloto.
- workflow/script de patch para integrar o item de navegação `Copiloto IA` ao `AppV04.jsx`.

**Importante:** o backend e os componentes estão versionados; a integração automática do `AppV04.jsx` depende da execução do patcher do GitHub Actions. Como a leitura do estado do workflow não está disponível neste conector, a presença final do item no menu deve ser confirmada no build/deploy antes de considerar a UI 100% concluída.

### Estratégia de modelos

A configuração inicial permanece em `gpt-5.6-luna` para tarefas de alto volume/custo sensível. A camada permite substituir tarefas de maior complexidade por `OPENAI_REASONING_MODEL`, sem trocar o modelo de imagem `gpt-image-2` por um modelo textual.

A documentação oficial atual da OpenAI posiciona GPT-5.6 Luna para workloads de menor custo e confirma Responses API, Web Search, File Search e entrada de imagem nos modelos atuais. citeturn0search0

### Conhecimento interno

O File Search foi preparado de forma opcional para não quebrar o projeto atual. A variável `OPENAI_VECTOR_STORE_ID` habilita o acesso a um vector store já configurado na conta OpenAI. Sem essa variável, o endpoint retorna claramente que a capacidade está desabilitada em vez de fingir que há uma base de conhecimento.

### Commits desta etapa

- `51f4b334bec30125902538030fe4067d56d94302` — núcleo `server/aiBrain.js`.
- `f1dd27b0ba024bac8aad18ba333ae3ff126067a8` — patcher da integração server-side.
- `971d8a87edb4e36da7a4c60ee6b3c48715b13ff0` — workflow de aplicação do patch server-side.
- `f6487e2d16036a3b58fff793a4f725263caab485` — disparo do patcher server-side.
- `f883fdb4d054868db1246f40a35da3f0041696b1` — cliente frontend da IA.
- `e2345048e505a848e72df88b8695df6240b1d9be` — componente Copilot.
- `6e389412b83fbd13b0efd274753d7df8b0cf41f5` — CSS do Copilot.
- `784ca028c338ebbee2cba4a9205f08c04a411081` — inclusão do CSS no entrypoint.
- `1858c3fb33cde2b9bf076b5cbbba7585b441145e` — patcher da UI do Copilot.
- `fbe56a165a69db1a1ae3f6b4b09b12780cbdecfa` — workflow da UI do Copilot.
- `dfcce80ed292dfc85b10a0b25ab4dbf627bd38ea` — disparo do patcher da UI.

## Estado atual

| Módulo | Estado | Natureza |
|---|---|---|
| Cadastro de produtos | 🟢 funcional | link/manual |
| Catálogo salvo | 🟢 funcional | localStorage |
| Product Domain | 🟢 funcional | determinístico |
| Creative Intelligence | 🟢 funcional | determinístico |
| Creative Director | 🟢 funcional | recomendação local + IA central disponível |
| Creative Score | 🟢 funcional | determinístico |
| Campaign Score | 🟢 funcional | determinístico |
| Quality Gate | 🟢 funcional | determinístico + IA visual disponível via endpoint |
| Prompt Engine | 🟢 funcional | local + IA |
| Storyboard | 🟢 funcional | local |
| Video Director | 🟡 preparado | provider real ainda precisa validação end-to-end |
| OpenAI Images | 🟡 preparado | REAL no backend; mock apenas para desenvolvimento |
| Gemini/Interactions | 🟡 preparado | não validado end-to-end |
| Veo | 🔴 não implementado | não substituir Gemini por nome de modelo |
| Campaign Builder | 🟡 parcial | builder local |
| Learning Engine | 🟡 parcial | localStorage + análise IA disponível |
| Content Library | 🟢 funcional | localStorage |
| Model Library | 🟢 funcional | localStorage + seleção IA disponível |
| Analytics | 🟡 parcial | métricas manuais + análise IA disponível |
| A/B Testing | 🟡 estrutural | comparação completa pendente |
| Campaign Workspace | 🟡 parcial | conteúdo salvo existe |
| Descoberta pública por fonte | 🟡 em refatoração | OpenAI Web Search disponível na arquitetura de IA |
| Autenticação do painel | 🟡 em correção/validação | token de acesso + backend |
| Cérebro central de IA | 🟢 implementado | `server/aiBrain.js` + endpoints protegidos |
| Copiloto IA | 🟡 implementado no código | componente criado; menu precisa validação no build |
| Conhecimento interno | 🟡 preparado | depende de `OPENAI_VECTOR_STORE_ID` |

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
- `src/services/aiBrain.js`: cliente frontend da inteligência central.
- `src/components/AiCopilot.jsx`: interface do copiloto.
- `server/mediaHandlers.js`: fronteira server-side de mídia.
- `server/productAi.js`: análise de produtos com OpenAI e pesquisa web.
- `server/aiBrain.js`: orquestração central de inteligência OpenAI.
- `server/publicDiscoveryFast.js`: descoberta pública por fontes e imagens; mecanismo atual em processo de substituição.
- `server/creativePlan.js`: plano criativo estruturado por IA.
- `server/providerSecrets.js`: armazenamento criptografado de credenciais.
- `server/imageServer.js`: servidor HTTP, API e frontend no Render.

## Legado conhecido

A entrada antiga `src/App.jsx` foi removida porque não era montada por `src/main.jsx`. O componente `src/components/RadarDiscovery.jsx` e o dataset legado `src/data/discovery.js` também foram removidos. `src/AppV04.jsx` ainda contém internamente partes antigas do componente Radar e discovery para preservar compatibilidade, mas a experiência visível atual prioriza cadastro e catálogo salvo.

## Riscos atuais

1. O CI precisa ser mantido verde e validado após as últimas alterações.
2. O armazenamento de credenciais em `server/providerSecrets.js` usa arquivo local criptografado. O serviço Render atual está no plano Free e sem disco persistente; portanto, credenciais salvas pelo painel podem ser perdidas após reinício/redeploy.
3. As APIs de provider em `server/imageServer.js` possuem camada de autenticação por token de acesso, mas ainda precisam de validação end-to-end em produção.
4. O catálogo e o estado do workspace usam localStorage; ainda não existe persistência por usuário em banco.
5. A autenticação do provider confirma acesso à API, mas não garante que uma operação específica de geração esteja liberada por quota, billing ou política da conta.
6. A documentação antiga e o `.env.example` tinham referência ao modelo de imagem inexistente no adapter atual; ambos foram alinhados para `gpt-image-2`.
7. O repositório ainda contém documentação histórica de Lovable/Netlify que não representa o runtime atual do Render e deve ser tratada como legado, não como arquitetura ativa.
8. A descoberta pública depende de páginas acessíveis sem autenticação; TikTok Shop, Shopee e outros sites podem bloquear scraping, alterar HTML ou retornar páginas de desafio. A migração para OpenAI Web Search deve reduzir parte da complexidade, mas não garante que toda página comercial seja acessível.
9. A validação de URLs de imagem/referência ainda precisa de endurecimento contra DNS rebinding antes de considerar o fluxo público seguro.
10. A integração visual do Copilot deve ser confirmada no build, porque o conector atual não expõe o estado final de execução dos workflows de patch.
11. O File Search está preparado, mas depende da configuração externa de um vector store OpenAI.

## Próximas prioridades

1. Validar no Render o build que contém `server/aiBrain.js` e os endpoints `/api/ai/*`.
2. Confirmar no navegador a presença do menu `Copiloto IA` e, se o patcher não tiver sido aplicado, integrar o componente ao `AppV04.jsx` diretamente.
3. Ligar a inteligência de produto da nova camada ao fluxo de descoberta para separar definitivamente descoberta, verificação e score.
4. Ligar seleção automática de modelo ao modo `Criar com IA`.
5. Ligar Quality Gate visual ao resultado real de cada imagem antes de liberar aprovação.
6. Ligar copy e roteiro gerados pela IA ao fechamento do vídeo.
7. Enviar resultados salvos para a análise de performance e alimentar o Learning Engine.
8. Configurar `OPENAI_VECTOR_STORE_ID` quando houver uma base interna que deva ser consultada pelo Copilot.
9. Validar CI/lint/test/build depois das últimas alterações.
10. Testar geração real de imagem com produto/modelo de referência usando `gpt-image-2`, sem fallback mock silencioso.
11. Manter este arquivo atualizado a cada alteração relevante para permitir continuidade em outro chat.

## Registro de mudanças recentes — 11/09/2026 — Custos, economia e simplificação da experiência

### Controle de custos

Foi criado `src/services/usageTracker.js` para registrar, no navegador, as ações que geram consumo e calcular uma estimativa de custo por ação. O painel `src/components/CostCenter.jsx` apresenta gasto estimado do mês, orçamento configurado por provider, saldo estimado, custo aproximado por ação e histórico.

A estimativa usa como referência inicial GPT-5.6 Luna a US$0,20/1M tokens de entrada e US$1,20/1M de saída, pesquisa web a US$0,01 por chamada + tokens de pesquisa, e GPT Image 2 em qualidade média 1024x1536 em aproximadamente US$0,041 por imagem. Os valores publicados pelos providers podem mudar e o painel deixa explícito que não consulta o saldo financeiro real da conta.

Vídeo usa uma tarifa configurável no rastreador. O valor padrão atual é US$0,10/segundo como referência econômica para vídeo, devendo ser revisado quando o modelo de vídeo efetivamente utilizado for alterado ou confirmado.

### Economia automática

O sistema deve priorizar planejamento e decisão com modelos de texto econômicos, evitar gerar mídia antes da aprovação, limitar conceitos de imagem e registrar o custo estimado de cada ação. O objetivo é reduzir desperdício sem reduzir a qualidade da inteligência.

### Simplificação da interface

A navegação visível foi reduzida para: **Início, Produtos, Meus conteúdos, Resultados, IA e custos, Configurações**. A biblioteca de modelos deixou de ser uma tela principal porque é uma configuração interna da IA.

Configurações foram reescritas para linguagem de usuário final. Informações como transporte, capabilities, status técnicos e nomes internos de modelos deixaram de ser apresentados como parte da experiência principal. As conexões agora aparecem como serviços que precisam estar prontos, e não como infraestrutura técnica.

O Copiloto e o controle de custos passam a viver no mesmo espaço de IA, evitando criar telas técnicas separadas.

### Limite importante

O painel de custos é um **controle estimado de consumo do aplicativo**, não um extrato financeiro oficial da OpenAI ou Google. Uma chave de API comum não fornece ao aplicativo um saldo financeiro universal e confiável para exibição. Por isso, o usuário configura um orçamento mensal e o sistema desconta o consumo estimado registrado no navegador.

### Arquivos afetados

- `src/services/usageTracker.js`
- `src/components/CostCenter.jsx`
- `src/cost-center.css`
- `src/services/apiAuth.js` via patcher de registro automático
- `src/components/SettingsPage.jsx`
- `src/components/IntegrationsPanel.jsx`
- `src/AppV04.jsx` via patcher de navegação simples
- `src/main.jsx`
- workflows e scripts de aplicação correspondentes

### Próximos passos

1. Confirmar build/deploy final da navegação simples.
2. Validar que cada ação real registra uma estimativa no histórico.
3. Substituir estimativas fixas por usage real retornado pelos providers sempre que disponível.
4. Integrar o Quality Gate e a seleção de modelo ao fluxo automático de criação.
5. Revisar telas restantes e retirar qualquer texto técnico que ainda apareça para o usuário final.
