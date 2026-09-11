from pathlib import Path

p = Path('server/imageServer.js')
text = p.read_text()
if "import { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'" not in text:
    text = text.replace("import { generateCreativePlan } from './creativePlan.js'", "import { generateCreativePlan } from './creativePlan.js'\nimport { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'", 1)
text = text.replace("const isCreativePlan = request.method === 'POST' && url.pathname === '/api/creative/plan'", "const isCreativePlan = request.method === 'POST' && url.pathname === '/api/creative/plan'\n  const isProductAnalysis = request.method === 'POST' && url.pathname === '/api/products/analyze'", 1)
text = text.replace("const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProviderList", "const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProductAnalysis || isProviderList", 1)
old = "    if (isModelAnalysis) {\n      const body = await readJsonBody(request)\n      const result = await analyzeModelReferences({ images: body?.images, apiKey: runtimeEnv.OPENAI_API_KEY })\n      return sendJson(response, result.status, result)\n    }"
new = "    if (isModelAnalysis) {\n      const body = await readJsonBody(request)\n      const result = await analyzeModelReferences({ images: body?.images, apiKey: runtimeEnv.OPENAI_API_KEY })\n      return sendJson(response, result.status, result)\n    }\n\n    if (isProductAnalysis) {\n      const body = await readJsonBody(request)\n      const ai = await analyzeProductWithOpenAI(body?.product || {}, body?.query || body?.product?.name || 'produto')\n      if (!ai) return sendJson(response, 503, { ok: false, error: { code: 'PRODUCT_AI_UNAVAILABLE', message: 'A análise por IA não está disponível no momento.', retryable: true } })\n      const product = mergeAiProduct(body?.product || {}, ai)\n      return sendJson(response, 200, { ok: true, product })\n    }"
if old not in text: raise SystemExit('imageServer model analysis target missing')
text=text.replace(old,new,1)
p.write_text(text)

p = Path('src/components/ProductManager.jsx')
text = p.read_text()
old = "const addProduct=product=>{const normalized=normalizeProduct(product);const next=[normalized,...products.filter(item=>item.id!==normalized.id)];setProducts(next);saveProducts(next);setResults(current=>current.filter(item=>item.id!==normalized.id));setStatus('Produto aprovado e salvo no catálogo.')}"
new = "const addProduct=async product=>{const normalized=normalizeProduct(product);const next=[normalized,...products.filter(item=>item.id!==normalized.id)];setProducts(next);saveProducts(next);setResults(current=>current.filter(item=>item.id!==normalized.id));setStatus('Produto salvo. Analisando com IA...');if(normalized.sourceMetadata?.aiProvider!=='openai'){try{const response=await fetch('/api/products/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({product:normalized,query:normalized.name})});const payload=await response.json().catch(()=>null);if(response.ok&&payload?.product){const enriched=normalizeProduct(payload.product);const updated=[enriched,...next.filter(item=>item.id!==enriched.id)];setProducts(updated);saveProducts(updated);setStatus(`Produto salvo e analisado pela IA. Score ${enriched.opportunityScore?.score ?? enriched.opportunity ?? '—'}.`);return}}catch{}setStatus('Produto salvo. A análise por IA ficará disponível quando o provider estiver pronto.')}else{setStatus('Produto salvo e analisado pela IA.')}}"
if old not in text: raise SystemExit('ProductManager addProduct target missing')
text=text.replace(old,new,1)
# Add an explicit reanalysis action to saved cards by augmenting the action area.
needle = "<button className=\"primary\" onClick={()=>selectProduct(product)} type=\"button\"><Check size={15}/> Usar na criação</button>"
replacement = "<button className=\"primary\" onClick={()=>selectProduct(product)} type=\"button\"><Check size={15}/> Usar na criação</button>{product.sourceMetadata?.aiProvider!=='openai'&&<button className=\"secondary\" onClick={async()=>{setStatus('Reanalisando produto com IA...');try{const response=await fetch('/api/products/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({product,query:product.name})});const payload=await response.json().catch(()=>null);if(!response.ok||!payload?.product)throw new Error(payload?.error?.message||'Não foi possível analisar.');const enriched=normalizeProduct(payload.product);const next=[enriched,...products.filter(item=>item.id!==enriched.id)];setProducts(next);saveProducts(next);setStatus(`Análise atualizada pela IA. Score ${enriched.opportunityScore?.score ?? enriched.opportunity ?? '—'}.`)}catch(error){setStatus(error.message||'Não foi possível analisar o produto.')}}} type=\"button\">✦ Analisar com IA</button>}"
if needle in text:
    text=text.replace(needle,replacement,1)
p.write_text(text)

print('product AI endpoint patch prepared')
