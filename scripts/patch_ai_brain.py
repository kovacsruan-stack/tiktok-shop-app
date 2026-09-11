from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
server = ROOT / 'server' / 'imageServer.js'
security = ROOT / 'server' / 'security.js'

text = server.read_text()
imp = "import { analyzeProductIntelligence, buildAiCreativePlan, selectBestModel, evaluateVisualQuality, generateContentCopy, buildVideoScript, analyzePerformance, runCopilot, runKnowledgeSearch } from './aiBrain.js'\n"
anchor = "import { assertSafeExternalUrl, authenticateRequest, enforceRateLimit, getClientIp, maxRequestBytes } from './security.js'\n"
if imp not in text:
    text = text.replace(anchor, anchor + imp)

flags = """  const isAiProduct = request.method === 'POST' && url.pathname === '/api/ai/product'\n  const isAiCreative = request.method === 'POST' && url.pathname === '/api/ai/creative'\n  const isAiModel = request.method === 'POST' && url.pathname === '/api/ai/model'\n  const isAiQuality = request.method === 'POST' && url.pathname === '/api/ai/quality'\n  const isAiCopy = request.method === 'POST' && url.pathname === '/api/ai/copy'\n  const isAiVideoScript = request.method === 'POST' && url.pathname === '/api/ai/video-script'\n  const isAiPerformance = request.method === 'POST' && url.pathname === '/api/ai/performance'\n  const isAiCopilot = request.method === 'POST' && url.pathname === '/api/ai/copilot'\n  const isAiKnowledge = request.method === 'POST' && url.pathname === '/api/ai/knowledge'\n"""
if 'const isAiProduct' not in text:
    text = text.replace("  const isProviderDelete = request.method === 'DELETE' && url.pathname.startsWith('/api/providers/')\n", "  const isProviderDelete = request.method === 'DELETE' && url.pathname.startsWith('/api/providers/')\n" + flags)

route_flags = " || isAiProduct || isAiCreative || isAiModel || isAiQuality || isAiCopy || isAiVideoScript || isAiPerformance || isAiCopilot || isAiKnowledge"
text = text.replace("  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProductAnalysis || isProviderList || isProviderSave || isProviderTest || isProviderDelete", "  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProductAnalysis || isProviderList || isProviderSave || isProviderTest || isProviderDelete" + route_flags)

handler = """
    if (isAiProduct || isAiCreative || isAiModel || isAiQuality || isAiCopy || isAiVideoScript || isAiPerformance || isAiCopilot || isAiKnowledge) {
      const body = await readJsonBody(request)
      if (isAiProduct) {
        const result = await analyzeProductIntelligence({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, query: body?.query || '' })
        return sendJson(response, 200, { ok: true, intelligence: result })
      }
      if (isAiCreative) {
        const result = await buildAiCreativePlan({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, model: body?.model || {}, objective: body?.objective || 'Vender', localPlan: body?.localPlan || {} })
        return sendJson(response, 200, { ok: true, plan: result })
      }
      if (isAiModel) {
        const result = await selectBestModel({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, models: Array.isArray(body?.models) ? body.models : [], objective: body?.objective || 'Vender' })
        return sendJson(response, 200, { ok: true, selection: result })
      }
      if (isAiQuality) {
        const result = await evaluateVisualQuality({ apiKey: runtimeEnv.OPENAI_API_KEY, image: body?.image || '', product: body?.product || {}, model: body?.model || {}, plan: body?.plan || {} })
        return sendJson(response, 200, { ok: true, quality: result })
      }
      if (isAiCopy) {
        const result = await generateContentCopy({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, plan: body?.plan || {}, performance: body?.performance || null })
        return sendJson(response, 200, { ok: true, copy: result })
      }
      if (isAiVideoScript) {
        const result = await buildVideoScript({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, plan: body?.plan || {}, copy: body?.copy || null })
        return sendJson(response, 200, { ok: true, script: result })
      }
      if (isAiPerformance) {
        const result = await analyzePerformance({ apiKey: runtimeEnv.OPENAI_API_KEY, results: body?.results || [], contents: body?.contents || [] })
        return sendJson(response, 200, { ok: true, analysis: result })
      }
      if (isAiCopilot) {
        const result = await runCopilot({ apiKey: runtimeEnv.OPENAI_API_KEY, message: body?.message || '', context: body?.context || {}, knowledge: body?.knowledge || null })
        return sendJson(response, 200, { ok: true, copilot: result })
      }
      const result = await runKnowledgeSearch({ apiKey: runtimeEnv.OPENAI_API_KEY, query: body?.query || '' })
      return sendJson(response, 200, { ok: true, knowledge: result })
    }

"""
anchor2 = "    if (isCreativePlan) {"
if "if (isAiProduct || isAiCreative" not in text:
    text = text.replace(anchor2, handler + anchor2)

server.write_text(text)

sec = security.read_text()
if "['/api/ai/product'" not in sec:
    sec = sec.replace("  ['/api/providers/test', 20],\n", "  ['/api/providers/test', 20],\n  ['/api/ai/product', 20],\n  ['/api/ai/creative', 20],\n  ['/api/ai/model', 20],\n  ['/api/ai/quality', 10],\n  ['/api/ai/copy', 20],\n  ['/api/ai/video-script', 20],\n  ['/api/ai/performance', 10],\n  ['/api/ai/copilot', 30],\n  ['/api/ai/knowledge', 20],\n")
    security.write_text(sec)

print('AI brain server integration applied - trigger 2')
