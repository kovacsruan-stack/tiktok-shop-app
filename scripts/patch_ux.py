# UX patch: Products and Create content are intentionally separate workspaces.
from pathlib import Path
import re


def replace_once(text, old, new):
    if old in text:
        return text.replace(old, new, 1)
    return text


app = Path('src/AppV04.jsx')
text = app.read_text()

if "import ProductManager from './components/ProductManager'" not in text:
    text = text.replace(
        "import ModelLibraryPage from './components/ModelLibraryPage'\n",
        "import ModelLibraryPage from './components/ModelLibraryPage'\nimport ProductManager from './components/ProductManager'\n",
        1,
    )

text = text.replace("{ id: 'radar', label: 'Encontrar produtos', icon: Search },", "{ id: 'radar', label: 'Produtos', icon: Search },", 1)

campaign_start = text.find('function Campaigns(')
campaign_end = text.find('function Creatives(', campaign_start)
if campaign_start >= 0 and campaign_end > campaign_start:
    campaign_block = text[campaign_start:campaign_end]
    if '  onSelectProduct,\n}) {' not in campaign_block:
        campaign_block = campaign_block.replace(
            "  onOpenRadar,\n}) {\n  const product = selectedProduct",
            "  onOpenRadar,\n  onSelectProduct,\n}) {\n  const product = selectedProduct",
            1,
        )
    text = text[:campaign_start] + campaign_block + text[campaign_end:]

creation_start = "<section className=\"panel creation-start\"><div><span className=\"eyebrow\">CRIAR CONTEÚDO</span><h2>Comece escolhendo um produto</h2><p>O produto é escolhido na área Produtos. Depois disso, você volta para cá e continua o fluxo de estratégia, imagens, storyboard e vídeo.</p></div><button className=\"primary\" onClick={onOpenRadar} type=\"button\"><Search size={16} /> Abrir Produtos <ChevronRight size={16} /></button></section>"
old_required = "    return <ProductRequiredState title=\"Nenhum produto selecionado\" description=\"O fluxo de criação precisa começar no Radar para preservar o mesmo produto até o storyboard.\" onOpenRadar={onOpenRadar} />"
text = replace_once(text, old_required, f"    return {creation_start}")
text = replace_once(text, "    return <ProductManager embedded onSelectProduct={onSelectProduct} />", f"    return {creation_start}")

text = re.sub(
    r"radar: <Radar[\s\S]*?\n    campanhas:",
    "radar: <ProductManager embedded onSelectProduct={selectProduct} />,\n    campanhas:",
    text,
    count=1,
)

campaigns_match = re.search(r"^\s*campanhas: <Campaigns .*?$", text, flags=re.M)
if campaigns_match and 'onSelectProduct={selectProduct}' not in campaigns_match.group(0):
    line = campaigns_match.group(0)
    line = line[:-3] + ' onSelectProduct={selectProduct} />'
    text = text[:campaigns_match.start()] + line + text[campaigns_match.end():]

old_header_cta = """      {draftSnapshot
        ? <button className=\"primary\" onClick={onContinueDraft} type=\"button\"><Play size={17} /> Continuar</button>
        : <button className=\"primary\" onClick={onOpenRadar} type=\"button\"><Zap size={17} /> Encontrar produto</button>}"""
text = replace_once(text, old_header_cta, '')

dashboard_start = text.find('function Dashboard(')
dashboard_end = text.find('function Radar(', dashboard_start)
if dashboard_start >= 0 and dashboard_end > dashboard_start:
    dashboard_block = text[dashboard_start:dashboard_end]
    dashboard_block = dashboard_block.replace('  onOpenCreation,\n', '', 1)

    old_cards = """      <button className=\"home-action-card\" onClick={onOpenRadar} type=\"button\">
        <Search />
        <strong>Encontrar produto</strong>
        <span>Explore oportunidades com dados de teste e justificativa da IA.</span>
      </button>
      <button className=\"home-action-card\" onClick={onOpenCreation} type=\"button\">
        <Sparkles />
          <strong>Escolher produto</strong>
          <span>Entre no workspace depois de selecionar um produto.</span>
      </button>"""
    new_cards = """      <button className=\"home-action-card\" onClick={onOpenRadar} type=\"button\">
        <Package />
        <strong>Produtos</strong>
        <span>Cadastre, importe, pesquise e escolha produtos para iniciar uma criação.</span>
      </button>"""
    dashboard_block = replace_once(dashboard_block, old_cards, new_cards)
    text = text[:dashboard_start] + dashboard_block + text[dashboard_end:]

settings_props_old = "configuracoes: <SettingsPage workspace={workspace} providers={providers} products={productsList} modelBases={models} onSaveProvider={saveProvider} onRemoveProvider={removeProvider} />"
settings_props_new = "configuracoes: <SettingsPage workspace={workspace} providers={providers} products={productsList} modelBases={models} creationModes={creationModes} objectiveOptions={objectiveOptions} formats={formats} creationMode={creationMode} contentObjective={contentObjective} selectedFormat={selectedFormat} onChangeCreationMode={setCreationMode} onChangeObjective={setContentObjective} onChangeFormat={setSelectedFormat} onSaveProvider={saveProvider} onRemoveProvider={removeProvider} />"
text = replace_once(text, settings_props_old, settings_props_new)

text = replace_once(text, "function Results({ savedContents, onUpdateContent }) {", "function Results({ savedContents, onUpdateContent, onOpenContents }) {")

results_match = re.search(r"function Results\([\s\S]*?\n}\n\nfunction conceptsLength", text)
if results_match:
    results_fn = results_match.group(0)
    if 'results-empty' not in results_fn:
        needle = "</section><section className=\"panel learning\">"
        empty = "</section>{!savedContents.length && <section className=\"panel results-empty\"><div><span className=\"eyebrow\">RESULTADOS MANUAIS</span><h2>Registre os resultados do conteúdo</h2><p>Primeiro salve um conteúdo em Meus conteúdos. Depois você poderá lançar visualizações, curtidas, comentários e conversões aqui.</p></div><button className=\"primary\" onClick={onOpenContents} type=\"button\">Abrir Meus conteúdos <ChevronRight size={16} /></button></section>}<section className=\"panel learning\">"
        results_fn = replace_once(results_fn, needle, empty)
        text = text[:results_match.start()] + results_fn + text[results_match.end():]

text = replace_once(
    text,
    "resultados: <Results savedContents={savedContents} onUpdateContent={updateContent} />",
    "resultados: <Results savedContents={savedContents} onUpdateContent={updateContent} onOpenContents={() => navigate('conteudos')} />",
)

# Dashboard product cards should use the real imported/catalog image instead of a package placeholder.
if 'function resolveProductImage(product)' not in text:
    anchor = "function Score({ value, label }) {"
    helper = """function resolveProductImage(product) {
  return product?.image
    || product?.images?.[0]
    || product?.sourceMetadata?.imageUrl
    || product?.sourceMetadata?.image
    || product?.sourceMetadata?.thumbnailUrl
    || product?.sourceMetadata?.thumbnail
    || ''
}

"""
    text = replace_once(text, anchor, helper + anchor)

old_product_card = """function ProductCard({ product, isFavorite, onSelect, onToggleFavorite }) {
  return <article className=\"product-card\">
    <button className=\"product-favorite-button\" onClick={() => onToggleFavorite(product.id)} type=\"button\" aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}>
      <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
    <button className=\"product-card-main\" onClick={() => onSelect(product)} type=\"button\">
      <div className=\"product-thumb\"><Package size={30} /></div>"""
new_product_card = """function ProductCard({ product, isFavorite, onSelect, onToggleFavorite }) {
  const image = resolveProductImage(product)

  return <article className=\"product-card\">
    <button className=\"product-favorite-button\" onClick={() => onToggleFavorite(product.id)} type=\"button\" aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}>
      <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
    <button className=\"product-card-main\" onClick={() => onSelect(product)} type=\"button\">
      <div className=\"product-thumb\">{image ? <img src={image} alt={product.name} loading=\"lazy\" onError={event => { event.currentTarget.style.display = 'none' }} /> : <Package size={30} />}</div>"""
text = replace_once(text, old_product_card, new_product_card)

if 'function Radar({' in text and '// eslint-disable-next-line no-unused-vars\nfunction Radar({' not in text:
    text = text.replace('function Radar({', '// eslint-disable-next-line no-unused-vars\nfunction Radar({', 1)
for name in ['productProviderContext', 'productsStatus', 'productsError', 'addCatalogProduct']:
    marker = '// eslint-disable-next-line no-unused-vars\n'
    declaration = f'const {name} ='
    if declaration in text and f'{marker}{declaration}' not in text:
        text = text.replace(declaration, f'{marker}{declaration}', 1)

app.write_text(text)

settings = Path('src/components/SettingsPage.jsx')
settings_text = settings.read_text()
settings_text = settings_text.replace(
    "import { Bot, Check, Image, Settings, Sparkles, Video } from 'lucide-react'",
    "import { Bot, Check, Image, Settings, Sparkles } from 'lucide-react'",
    1,
)
settings.write_text(settings_text)

main = Path('src/main.jsx')
main_text = main.read_text()
main_text = main_text.replace("import ProductManager from './components/ProductManager'\n", '')
main_text = main_text.replace("    <ProductManager />\n", '')
if "import './product-manager-overrides.css'" not in main_text:
    main_text = main_text.replace("import './product-manager.css'\n", "import './product-manager.css'\nimport './product-manager-overrides.css'\n", 1)
main.write_text(main_text)
