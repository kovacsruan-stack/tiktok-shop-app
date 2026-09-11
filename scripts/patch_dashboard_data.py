from pathlib import Path

# Dashboard: never surface explicit mock/demo catalog items as real products.
p = Path('src/AppV04.jsx')
text = p.read_text()
old = "const topProducts = [...productsList].sort((a, b) => b.opportunity - a.opportunity).slice(0, 3)"
new = "const topProducts = [...productsList].filter(product => product?.source !== productSources.mock && product?.sourceMetadata?.providerStatus !== 'mock' && product?.sourceLabel !== 'MOCK').sort((a, b) => b.opportunity - a.opportunity).slice(0, 3)"
if old not in text:
    raise SystemExit('Dashboard topProducts target missing')
text = text.replace(old, new, 1)
old = '<span>Resultados mock</span><strong>{savedContents.reduce((sum, item) => sum + (item.results?.views || 0), 0)}</strong><small>dados de teste</small>'
new = '<span>Resultados</span><strong>{savedContents.reduce((sum, item) => sum + (item.results?.views || 0), 0)}</strong><small>desempenho registrado</small>'
if old not in text:
    raise SystemExit('Dashboard results target missing')
text = text.replace(old, new, 1)
old = "return Array.isArray(stored) ? stored.map(normalizeProduct) : []"
new = "return Array.isArray(stored) ? stored.map(normalizeProduct).filter(product => product.source !== productSources.mock && product.sourceMetadata?.providerStatus !== 'mock' && product.sourceLabel !== 'MOCK') : []"
if old not in text:
    raise SystemExit('readStoredProducts target missing')
text = text.replace(old, new, 1)
old = "setProductsList([...importedProducts, ...(response.products || []).filter(product => !storedIds.has(product.id))])"
new = "setProductsList([...importedProducts, ...(response.products || []).map(normalizeProduct).filter(product => product.source !== productSources.mock && product.sourceMetadata?.providerStatus !== 'mock' && product.sourceLabel !== 'MOCK' && !storedIds.has(product.id))])"
if old not in text:
    raise SystemExit('loadProductsCatalog target missing')
text = text.replace(old, new, 1)
old = '''function Score({ value, label }) {
  return <div className="score-row"><span>{label}</span><div className="score-track"><i style={{ width: `${value}%` }} /></div><strong>{value}</strong></div>
}'''
new = '''function Score({ value, label }) {
  const numericValue = Number.isFinite(Number(value)) ? Number(value) : 0
  const displayValue = Number.isFinite(Number(value)) ? Number(value) : '—'
  return <div className="score-row"><span>{label}</span><div className="score-track"><i style={{ width: `${numericValue}%` }} /></div><strong>{displayValue}</strong></div>
}'''
if old not in text:
    raise SystemExit('Score target missing')
text = text.replace(old, new, 1)
p.write_text(text)

# Remove arbitrary 50 defaults from the product domain. Missing data must stay missing.
p = Path('src/data/productDomain.js')
text = p.read_text()
text = text.replace('function toScoreValue(value, fallback = 50) {', 'function toScoreValue(value, fallback = null) {', 1)
text = text.replace("source: rawProduct.source || productSources.mock,", "source: rawProduct.source || productSources.manual,", 1)
text = text.replace("sourceLabel: productSourceLabels[rawProduct.source || productSources.mock] || 'MOCK',", "sourceLabel: productSourceLabels[rawProduct.source || productSources.manual] || 'MANUAL',", 1)
replacements = {
    "viral: toScoreValue(scores.viral, rawProduct.viral ?? 50),": "viral: toScoreValue(scores.viral, rawProduct.viral),",
    "aiVideo: toScoreValue(scores.aiVideo, rawProduct.aiVideo ?? 50),": "aiVideo: toScoreValue(scores.aiVideo, rawProduct.aiVideo),",
    "contentDemo: toScoreValue(scores.contentDemo, rawProduct.demo ?? 50),": "contentDemo: toScoreValue(scores.contentDemo, rawProduct.demo),",
    "commercial: toScoreValue(scores.commercial, rawProduct.commercial ?? 50),": "commercial: toScoreValue(scores.commercial, rawProduct.commercial),",
    "productionCost: toScoreValue(scores.productionCost, rawProduct.cost ?? 50),": "productionCost: toScoreValue(scores.productionCost, rawProduct.cost),",
    "opportunity: toScoreValue(scores.opportunity, rawProduct.opportunity ?? 50),": "opportunity: toScoreValue(scores.opportunity, rawProduct.opportunity),",
    "saturation: toScoreValue(scores.saturation, rawProduct.saturation ?? 50),": "saturation: toScoreValue(scores.saturation, rawProduct.saturation),",
    "viral: toScoreValue(scores.viral, rawProduct.viral ?? 50),": "viral: toScoreValue(scores.viral, rawProduct.viral),",
    "aiVideo: toScoreValue(scores.aiVideo, rawProduct.aiVideo ?? 50),": "aiVideo: toScoreValue(scores.aiVideo, rawProduct.aiVideo),",
    "demo: toScoreValue(scores.contentDemo, rawProduct.demo ?? 50),": "demo: toScoreValue(scores.contentDemo, rawProduct.demo),",
    "commercial: toScoreValue(scores.commercial, rawProduct.commercial ?? 50),": "commercial: toScoreValue(scores.commercial, rawProduct.commercial),",
    "cost: toScoreValue(scores.productionCost, rawProduct.cost ?? 50),": "cost: toScoreValue(scores.productionCost, rawProduct.cost),",
    "opportunity: toScoreValue(scores.opportunity, rawProduct.opportunity ?? 50),": "opportunity: toScoreValue(scores.opportunity, rawProduct.opportunity),",
    "saturation: toScoreValue(scores.saturation, rawProduct.saturation ?? 50),": "saturation: toScoreValue(scores.saturation, rawProduct.saturation),",
}
for old, new in replacements.items():
    if old not in text:
        raise SystemExit(f'productDomain target missing: {old}')
    text = text.replace(old, new, 1)
p.write_text(text)

# Research/scoring: no invented mid-point values.
p = Path('src/data/productResearch.js')
text = p.read_text()
for old, new in [
    ("parsePercent(product.trendSignal) ?? parsePercent(product.trend) ?? parsePercent(product.viral) ?? 50", "parsePercent(product.trendSignal) ?? parsePercent(product.trend) ?? parsePercent(product.viral) ?? 0"),
    ("product.saturation ?? product.scores?.saturation ?? 50", "product.saturation ?? product.scores?.saturation ?? 0"),
    ("    : Math.max(50, evidenceDemonstrability)", "    : evidenceDemonstrability"),
    ("product.productionCost ?? product.scores?.productionCost ?? 50", "product.productionCost ?? product.scores?.productionCost ?? 0"),
]:
    if old not in text:
        raise SystemExit(f'productResearch target missing: {old}')
    text = text.replace(old, new, 1)
p.write_text(text)

p = Path('src/data/opportunityScore.js')
text = p.read_text()
old = "research.videoPotential ?? product.aiVideo ?? 50"
if old not in text:
    raise SystemExit('opportunityScore target missing')
text = text.replace(old, "research.videoPotential ?? product.aiVideo ?? 0", 1)
p.write_text(text)

# Stronger final CSS override for the two home cards.
p = Path('src/ui-polish.css')
text = p.read_text()
addition = '''
/* Dashboard action cards: keep copy visible even when legacy styles override button text. */
.home-action-grid .home-action-card { color: var(--text)!important; overflow: hidden; }
.home-action-grid .home-action-card > svg { color: var(--accent)!important; opacity: 1!important; visibility: visible!important; }
.home-action-grid .home-action-card > strong { color: var(--text)!important; opacity: 1!important; visibility: visible!important; font-size: 17px!important; line-height: 1.2!important; -webkit-text-fill-color: var(--text)!important; }
.home-action-grid .home-action-card > span { color: var(--muted)!important; opacity: 1!important; visibility: visible!important; font-size: 13px!important; line-height: 1.5!important; -webkit-text-fill-color: var(--muted)!important; }
'''
if 'Dashboard action cards: keep copy visible' not in text:
    p.write_text(text.rstrip() + addition)

# Token copy must match persistent browser storage behavior.
p = Path('src/components/AppAccessGate.jsx')
text = p.read_text()
old = 'O token fica apenas nesta sessão do navegador.'
if old in text:
    text = text.replace(old, 'O token é salvo neste navegador e reutilizado nas próximas visitas. Se os dados do site forem limpos ou você usar outro navegador/dispositivo, será solicitado novamente.', 1)
    p.write_text(text)

print('dashboard/data patch applied')
