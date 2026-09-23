# ACHADOS EM 1 MIN — CHANGELOG TÉCNICO

Este arquivo registra alterações relevantes para permitir a continuidade do projeto em outro chat.

## 2026-09-11 — Migração da descoberta para OpenAI Web Search

### Problema observado
A tela de pesquisa estava retornando resultados irrelevantes, misturando fontes, exibindo imagens quebradas e, em alguns casos, trazendo páginas que não correspondiam ao termo pesquisado. O usuário também observou o erro `Unexpected non-whitespace character after JSON at position 236` e comportamento inconsistente dos filtros TikTok Shop, Shopee, Mercado Livre e Web.

### Decisão
O Bing RSS deixa de ser o mecanismo principal de descoberta. A descoberta passa a usar a OpenAI Responses API com Web Search, usando `allowed_domains` para restringir cada fonte quando aplicável. A documentação atual da OpenAI confirma suporte a Web Search nos modelos GPT-5.6 e ao uso de restrições de domínio. citeturn0search0turn1search0

### Implementado
- `server/publicDiscoveryFast.js` foi reestruturado para usar OpenAI Web Search.
- A chave OpenAI é obtida pelo `server/providerSecrets.js`, respeitando a configuração segura existente.
- TikTok Shop, Shopee e Mercado Livre usam listas explícitas de domínios permitidos.
- Web exclui os domínios das fontes específicas para evitar mistura.
- A resposta da OpenAI usa Structured Outputs com schema de produtos.
- Cada URL retornada é validada novamente antes de ser aceita.
- A página real do produto é buscada pelo backend antes de criar o resultado.
- O sistema extrai `og:image`, `twitter:image`, JSON-LD e outras imagens da própria página.
- Resultado sem imagem real confirmada pela página não é exibido como produto encontrado.
- O score não recebe mais um `0`/score artificial durante a etapa de descoberta; descoberta e análise comercial ficam separadas.
- `src/components/ProductManager.jsx` foi preparado para tentar candidatos alternativos de imagem quando uma URL falhar e não exibir ícone de imagem quebrada.
- Os cards da descoberta receberam layout mais compacto e responsivo.
- A interface passou a identificar a área como pesquisa com IA e a ação como `Pesquisar produtos`.

### Arquivos relacionados
- `server/publicDiscoveryFast.js`
- `server/providerSecrets.js`
- `src/services/productDiscovery.js`
- `src/components/ProductManager.jsx`
- `src/product-radar-ai.css`
- `scripts/patch_discovery_ui_20260911.py`
- `.github/workflows/apply-discovery-ui.yml`

### Commits
- `981317fd5f507bbe550bde4bea9424895cda6cab` — descoberta com OpenAI Web Search e validação de página/imagem.
- `10daff30bb9a46f3afa1af367bcb0714befdb2ca` — adiciona patch de interface/fallback de imagens.
- `76bced13e8ed904aad9b3973b3eefc0c7e8bdcc9` — permite execução automática do patch de interface.

### Validação pendente
1. Aguardar o GitHub Actions aplicar o patch de `ProductManager`/CSS.
2. Aguardar o Render publicar os commits finais.
3. Testar `saia rosa` com somente TikTok Shop.
4. Testar `saia rosa` com somente Shopee.
5. Testar `saia rosa` com somente Mercado Livre.
6. Testar `saia rosa` com somente Web.
7. Testar combinações de fontes.
8. Confirmar que cada produto pertence à fonte selecionada.
9. Confirmar que as imagens são reais da página do produto e que não aparecem imagens quebradas.
10. Confirmar que o erro de JSON não retorna.
11. Confirmar que produtos irrelevantes, hotéis, serviços, artigos e páginas de categoria não aparecem como produtos.

### Regra de segurança do fluxo
Se uma fonte não conseguir retornar produtos reais com URL e imagem verificáveis, o sistema deve informar que não encontrou resultados confirmados em vez de preencher a tela com resultados inventados ou de outra fonte.

## 2026-09-23 — KOVI delivery contract

- Added `.kovi/project.yaml` for Project Factory integration and bounded delivery policies.
- Added `docs/KOVI_DELIVERY_GATE.md` for runtime, Chromium and provider-security gates.
