from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def patch(path, replacements):
    file = ROOT / path
    text = file.read_text()
    original = text
    for old, new in replacements:
        if old not in text:
            print(f'skip {path}: target not found: {old[:100]!r}')
            continue
        text = text.replace(old, new, 1)
    if text != original:
        file.write_text(text)
        print(f'patched {path}')

patch('server/security.js', [
("const buckets = new Map()", "const buckets = new Map()\nconst MAX_BUCKETS = 5000"),
("export function enforceRateLimit(ip, pathname) {\n  const limit = limits.get(pathname)", "export function enforceRateLimit(ip, pathname) {\n  if (buckets.size > MAX_BUCKETS) {\n    const now = Date.now()\n    for (const [key, value] of buckets) {\n      if (now - value.startedAt >= WINDOW_MS) buckets.delete(key)\n    }\n  }\n  const limit = limits.get(pathname)"),
("export function maxRequestBytes() {\n  return 20 * 1024 * 1024\n}", "export function maxRequestBytes() {\n  return 20 * 1024 * 1024\n}\n\nexport const MAX_IMAGE_CONCEPTS = 3\nexport const MAX_IMAGE_PROMPT_LENGTH = 9000\n\nexport function isAllowedReferenceMime(value = '') {\n  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())\n}"),
])

patch('server/imageServer.js', [
("import { analyzeModelReferences } from './modelAnalysis.js'", "import { analyzeModelReferences } from './modelAnalysis.js'\nimport { generateCreativePlan } from './creativePlan.js'"),
("  const isModelAnalysis = request.method === 'POST' && url.pathname === '/api/models/analyze'", "  const isModelAnalysis = request.method === 'POST' && url.pathname === '/api/models/analyze'\n  const isCreativePlan = request.method === 'POST' && url.pathname === '/api/creative/plan'"),
("  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isProviderList || isProviderSave || isProviderTest || isProviderDelete", "  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProviderList || isProviderSave || isProviderTest || isProviderDelete"),
("    if (isModelAnalysis) {\n      const body = await readJsonBody(request)", "    if (isCreativePlan) {\n      const body = await readJsonBody(request)\n      const result = await generateCreativePlan({ product: body?.product, model: body?.model, objective: body?.objective || 'Vender', localPlan: body?.localPlan || {}, apiKey: runtimeEnv.OPENAI_API_KEY, textModel: runtimeEnv.OPENAI_TEXT_MODEL })\n      return sendJson(response, 200, { ok: true, plan: result })\n    }\n\n    if (isModelAnalysis) {\n      const body = await readJsonBody(request)"),
])

patch('src/data/visualConcepts.js', [
("    productImage: product?.image || product?.images?.[0] || null,", "    productImage: product?.image || product?.images?.[0]?.src || product?.images?.[0]?.url || product?.sourceMetadata?.imageUrl || null,\n    modelReferences: (model?.references || []).map(reference => typeof reference === 'string' ? null : (reference?.src || reference?.url || reference?.imageUrl || null)).filter(Boolean).slice(0, 3),"),
])

patch('src/services/imageProvider.js', [
("      body: JSON.stringify({ concepts }),", "      body: JSON.stringify({ concepts: concepts.map(concept => ({ ...concept, prompt: String(concept.prompt || '').slice(0, 9000), productImage: concept.productImage || null, modelReferences: Array.isArray(concept.modelReferences) ? concept.modelReferences.slice(0, 3) : [] })) }),"),
])

patch('src/AppV04.jsx', [
("  const [creationMode, setCreationMode] = useState('assisted')", "  const [creationMode, setCreationMode] = useState('assisted')\n  const [aiPlan, setAiPlan] = useState(null)\n  const [aiPlanStatus, setAiPlanStatus] = useState('idle')\n  const [aiPlanError, setAiPlanError] = useState('')"),
("  const activePlan = useMemo(\n    () => {", "  useEffect(() => {\n    let cancelled = false\n    if (creationMode !== 'automatic' || !selectedProduct || !analysis) { setAiPlan(null); setAiPlanStatus('idle'); setAiPlanError(''); return undefined }\n    const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })\n    setAiPlanStatus('loading'); setAiPlanError('')\n    fetch('/api/creative/plan', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }) })\n      .then(async response => { const payload = await response.json().catch(() => ({})); if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.'); return payload.plan })\n      .then(plan => { if (!cancelled) { setAiPlan(plan); setAiPlanStatus('ready') } })\n      .catch(error => { if (!cancelled) { setAiPlan(null); setAiPlanStatus('error'); setAiPlanError(error.message || 'OpenAI indisponível.') } })\n    return () => { cancelled = true }\n  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])\n\n  const activePlan = useMemo(\n    () => {"),
("      return buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, {\n        objective: contentObjective,\n        analysis,\n        strategyId: selectedStrategyId,\n      })", "      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })\n      if (creationMode !== 'automatic' || !aiPlan) return localPlan\n      return { ...localPlan, ...aiPlan, formatId: aiPlan.formatId || localPlan.formatId, formatLabel: formats.find(item => item.id === (aiPlan.formatId || localPlan.formatId))?.name || localPlan.formatLabel, sceneCount: aiPlan.sceneCount || localPlan.sceneCount, audio: aiPlan.audio || localPlan.audio, budget: aiPlan.budget || localPlan.budget, objective: aiPlan.objective || localPlan.objective, analysis: aiPlan.analysis || localPlan.analysis, visualApproach: { ...localPlan.visualApproach, ...(aiPlan.visualApproach || {}) }, source: 'openai' }"),
("  }, [analysis, contentObjective, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])", "  }, [aiPlan, analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])",),
("    <section className=\"home-action-grid\">", "    <div className=\"home-brand-line\"><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div>\n\n    <section className=\"home-action-grid\">")
])

print('audit final patch complete')
