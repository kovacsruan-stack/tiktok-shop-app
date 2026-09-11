from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def patch(path, replacements):
    file = ROOT / path
    text = file.read_text()
    original = text
    for old, new in replacements:
        if old not in text:
            raise SystemExit(f'Patch target not found in {path}: {old[:120]!r}')
        text = text.replace(old, new, 1)
    if text != original:
        file.write_text(text)
        print(f'patched {path}')

# Security: clean stale buckets and tighten request limits.
patch('server/security.js', [
("const buckets = new Map()", "const buckets = new Map()\nconst MAX_BUCKETS = 5000"),
("export function enforceRateLimit(ip, pathname) {\n  const limit = limits.get(pathname)", "export function enforceRateLimit(ip, pathname) {\n  if (buckets.size > MAX_BUCKETS) {\n    const now = Date.now()\n    for (const [key, value] of buckets) {\n      if (now - value.startedAt >= WINDOW_MS) buckets.delete(key)\n    }\n  }\n  const limit = limits.get(pathname)"),
("export function maxRequestBytes() {\n  return 20 * 1024 * 1024\n}", "export function maxRequestBytes() {\n  return 20 * 1024 * 1024\n}\n\nexport const MAX_IMAGE_CONCEPTS = 3\nexport const MAX_IMAGE_PROMPT_LENGTH = 9000\n\nexport function isAllowedReferenceMime(value = '') {\n  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())\n}"),
])

# Creative director endpoint.
patch('server/imageServer.js', [
("import { analyzeModelReferences } from './modelAnalysis.js'", "import { analyzeModelReferences } from './modelAnalysis.js'\nimport { generateCreativePlan } from './creativePlan.js'\nimport { MAX_IMAGE_CONCEPTS, MAX_IMAGE_PROMPT_LENGTH } from './security.js'"),
("  const isModelAnalysis = request.method === 'POST' && url.pathname === '/api/models/analyze'", "  const isModelAnalysis = request.method === 'POST' && url.pathname === '/api/models/analyze'\n  const isCreativePlan = request.method === 'POST' && url.pathname === '/api/creative/plan'"),
("  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isProviderList || isProviderSave || isProviderTest || isProviderDelete", "  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProviderList || isProviderSave || isProviderTest || isProviderDelete"),
("    if (isModelAnalysis) {\n      const body = await readJsonBody(request)", "    if (isCreativePlan) {\n      const body = await readJsonBody(request)\n      const result = await generateCreativePlan({\n        product: body?.product,\n        model: body?.model,\n        objective: body?.objective || 'Vender',\n        localPlan: body?.localPlan || {},\n        apiKey: runtimeEnv.OPENAI_API_KEY,\n        textModel: runtimeEnv.OPENAI_TEXT_MODEL,\n      })\n      return sendJson(response, 200, { ok: true, plan: result })\n    }\n\n    if (isModelAnalysis) {\n      const body = await readJsonBody(request)"),
])

# Image fidelity: send product/model references with every real generation request.
patch('src/data/visualConcepts.js', [
("    productImage: product?.image || product?.images?.[0] || null,", "    productImage: product?.image || product?.images?.[0]?.src || product?.images?.[0]?.url || product?.sourceMetadata?.imageUrl || null,\n    modelReferences: (model?.references || []).map(reference => typeof reference === 'string' ? null : (reference?.src || reference?.url || reference?.imageUrl || null)).filter(Boolean).slice(0, 3),"),
])

patch('src/services/imageProvider.js', [
("      body: JSON.stringify({ concepts }),", "      body: JSON.stringify({ concepts: concepts.map(concept => ({\n        ...concept,\n        prompt: String(concept.prompt || '').slice(0, 9000),\n        productImage: concept.productImage || null,\n        modelReferences: Array.isArray(concept.modelReferences) ? concept.modelReferences.slice(0, 3) : [],\n      })) }),"),
])

# Make automatic mode truly use OpenAI's creative API and expose its source.
patch('src/AppV04.jsx', [
("  const [creationMode, setCreationMode] = useState('assisted')", "  const [creationMode, setCreationMode] = useState('assisted')\n  const [aiPlan, setAiPlan] = useState(null)\n  const [aiPlanStatus, setAiPlanStatus] = useState('idle')\n  const [aiPlanError, setAiPlanError] = useState('')"),
("  const activePlan = useMemo(\n    () => {", "  useEffect(() => {\n    let cancelled = false\n    if (creationMode !== 'automatic' || !selectedProduct || !analysis) {\n      setAiPlan(null)\n      setAiPlanStatus('idle')\n      setAiPlanError('')\n      return undefined\n    }\n    const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, {\n      objective: contentObjective,\n      analysis,\n      strategyId: selectedStrategyId,\n    })\n    setAiPlanStatus('loading')\n    setAiPlanError('')\n    fetch('/api/creative/plan', {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },\n      body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),\n    })\n      .then(async response => {\n        const payload = await response.json().catch(() => ({}))\n        if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')\n        return payload.plan\n      })\n      .then(plan => { if (!cancelled) { setAiPlan(plan); setAiPlanStatus('ready') } })\n      .catch(error => { if (!cancelled) { setAiPlan(null); setAiPlanStatus('error'); setAiPlanError(error.message || 'OpenAI indisponível.') } })\n    return () => { cancelled = true }\n  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])\n\n  const activePlan = useMemo(\n    () => {"),
("      return buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, {\n        objective: contentObjective,\n        analysis,\n        strategyId: selectedStrategyId,\n      })", "      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, {\n        objective: contentObjective,\n        analysis,\n        strategyId: selectedStrategyId,\n      })\n      if (creationMode !== 'automatic' || !aiPlan) return localPlan\n      return {\n        ...localPlan,\n        ...aiPlan,\n        formatId: aiPlan.formatId || localPlan.formatId,\n        formatLabel: formats.find(item => item.id === (aiPlan.formatId || localPlan.formatId))?.name || localPlan.formatLabel,\n        sceneCount: aiPlan.sceneCount || localPlan.sceneCount,\n        audio: aiPlan.audio || localPlan.audio,\n        budget: aiPlan.budget || localPlan.budget,\n        objective: aiPlan.objective || localPlan.objective,\n        analysis: aiPlan.analysis || localPlan.analysis,\n        visualApproach: { ...localPlan.visualApproach, ...(aiPlan.visualApproach || {}) },\n        source: 'openai',\n      }"),
("  }, [analysis, contentObjective, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])", "  }, [aiPlan, analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])", 1),
])

# Home branding and action-card readability.
patch('src/AppV04.jsx', [
("    <section className=\"home-action-grid\">", "    <div className=\"home-brand-line\"><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div>\n\n    <section className=\"home-action-grid\">"),
])

# Creation page should clearly show AI provider state.
patch('src/AppV04.jsx', [
("      <div className=\"mode-description\">\n        {creationModes.find(mode => mode.id === creationMode)?.description}\n      </div>", "      <div className=\"mode-description\">\n        {creationModes.find(mode => mode.id === creationMode)?.description}\n        {creationMode === 'automatic' && <span className=\"ai-plan-status\">{aiPlanStatus === 'loading' ? 'Consultando OpenAI...' : aiPlanStatus === 'ready' ? '✓ Estratégia decidida pela OpenAI' : aiPlanStatus === 'error' ? `⚠ ${aiPlanError}` : 'Aguardando análise da OpenAI'}</span>}\n      </div>"),
])

# Visual panel: make provenance and reference usage explicit.
patch('src/components/VisualConceptsPanel.jsx', [
("          <span>{providerMode === 'api' ? 'Provider OpenAI ativo via endpoint do servidor.' : 'Provider mock ativo para demonstração local.'}</span>", "          <span>{providerMode === 'api' ? 'Provider OpenAI ativo via endpoint do servidor.' : 'Provider mock ativo para demonstração local.'}</span>\n          <span>Referências: {product?.productImage || product?.image || product?.images?.[0] ? 'produto selecionado' : 'produto sem imagem'} + {(model?.references || []).filter(reference => typeof reference !== 'string' && (reference?.src || reference?.url || reference?.imageUrl)).length} referência(s) reais da modelo.</span>"),
])

# CSS polish.
css = ROOT / 'src/styles.css'
text = css.read_text()
if '/* Audit final polish */' not in text:
    text += '''\n\n/* Audit final polish */\n.home-brand-line { display:flex; align-items:center; gap:10px; margin:-8px 0 14px; font-size:12px; color:var(--muted); }\n.home-brand-line strong { color:var(--text); font-size:13px; }\n.home-brand-line span { color:var(--accent); }\n.home-action-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; margin-bottom:34px; }\n.home-action-card { min-height:148px; padding:20px; display:grid; align-content:center; justify-items:start; gap:7px; text-align:left; color:var(--text); background:linear-gradient(135deg,rgba(18,40,30,.95),rgba(9,22,16,.98)); border:1px solid rgba(126,255,54,.16); border-radius:18px; }\n.home-action-card svg { color:var(--accent); margin-bottom:8px; }\n.home-action-card strong { display:block; color:var(--text); font-size:17px; }\n.home-action-card span { display:block; color:var(--muted); font-size:12px; line-height:1.5; max-width:520px; }\n.ai-plan-status { display:block; margin-top:9px; color:var(--accent); font-size:11px; }\n.visual-concepts-toolbar > div:first-child span { display:block; margin-top:4px; }\n.product-thumb { height:250px; padding:14px; overflow:hidden; background:#f3f4f2; }\n.product-thumb img { width:100%; height:100%; object-fit:contain; transition:transform .2s ease; }\n.product-card-main:hover .product-thumb img { transform:scale(1.035); }\n@media (max-width: 760px) { .home-action-grid { grid-template-columns:1fr; } .home-brand-line { margin-top:0; } }\n'''
    css.write_text(text)

print('audit final patch complete')
