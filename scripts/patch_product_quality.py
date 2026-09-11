from pathlib import Path

# 1) Public discovery: broaden search, use image results as a first-class fallback, and enrich with OpenAI when available.
p = Path('server/publicDiscoveryFast.js')
text = p.read_text()
if "import { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'" not in text:
    text = text.replace("import { normalizeProduct, productSources } from '../src/data/productDomain.js'", "import { normalizeProduct, productSources } from '../src/data/productDomain.js'\nimport { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'", 1)
text = text.replace("const timeoutMs = 7000", "const timeoutMs = 9000", 1)
old = "function extractBingImageUrls(html){const urls=[];const seen=new Set();const patterns=[/\\\"murl\\\":\\\"(https?:[^\\\"\\\\]+)\\\"/g,/murl=([^&\\\"']+)/g];for(const pattern of patterns){let match;while((match=pattern.exec(html))&&urls.length<maxImageCandidates){const url=decode(match[1]);if(!url||seen.has(url)||blockedImage.test(url))continue;try{if(new URL(url).protocol!=='https:')continue}catch{continue}seen.add(url);urls.push(url)}}return urls}"
new = "function extractBingImageCandidates(html){const items=[];const seen=new Set();const patterns=[/\\\"murl\\\":\\\"(https?:[^\\\"\\\\]+)\\\"[\\s\\S]{0,1800}?\\\"purl\\\":\\\"(https?:[^\\\"\\\\]+)\\\"/g,/\\\"t\\\":\\\"([^\\\"]+)\\\"[\\s\\S]{0,1200}?\\\"murl\\\":\\\"(https?:[^\\\"\\\\]+)\\\"/g];for(const pattern of patterns){let match;while((match=pattern.exec(html))&&items.length<maxImageCandidates){const first=decode(match[1]);const second=decode(match[2]);const imageUrl=first.startsWith('http')?first:second;const pageUrl=first.startsWith('http')?second:'';if(!imageUrl||seen.has(imageUrl)||blockedImage.test(imageUrl))continue;try{if(new URL(imageUrl).protocol!=='https:')continue}catch{continue}seen.add(imageUrl);items.push({imageUrl,pageUrl,title:first.startsWith('http')?'':first})}}return items}"
if old in text:
    text = text.replace(old, new, 1)
else:
    text = text.replace("function extractBingImageUrls(html){", "function extractBingImageCandidates(html){", 1)
text = text.replace("return extractBingImageUrls(result.text)", "return extractBingImageCandidates(result.text)", 1)
# Replace image search function to return candidates instead of bare URLs.
old = "async function searchImages(query,source,fetchImpl){const scoped=source.domain?`site:${source.domain} ${query}`:query;try{const result=await fetchText(`https://www.bing.com/images/search?q=${encodeURIComponent(scoped)}&form=HDRSC2&setlang=pt-BR`,fetchImpl);return extractBingImageCandidates(result.text)}catch{return[]}}"
new = "async function searchImages(query,source,fetchImpl){const scoped=source.domain?`site:${source.domain} ${query}`:query;try{const result=await fetchText(`https://www.bing.com/images/search?q=${encodeURIComponent(scoped)}&form=HDRSC2&setlang=pt-BR`,fetchImpl);return extractBingImageCandidates(result.text)}catch{return[]}}"
if old in text: text=text.replace(old,new,1)
# Broaden web search: source domains remain a preference, not a hard gate for generic discovery.
text = text.replace("const scoped=source.domain?`site:${source.domain} ${query}`:query;const endpoint=", "const scoped=source.domain?`${query} ${source.label}`:query;const endpoint=", 1)
text = text.replace("const scoped=source.domain?`site:${source.domain} ${query}`:query;try{const result=await fetchText(`https://www.bing.com/search?q=", "const scoped=source.domain?`${query} ${source.label}`:query;try{const result=await fetchText(`https://www.bing.com/search?q=", 1)
# Relax RSS filtering and keep source matching only when possible.
text = text.replace("const rss=rssItems.map(item=>({url:absoluteUrl", "const rss=rssItems.map(item=>({url:absoluteUrl", 1)
text = text.replace("})).filter(item=>item.url&&item.title&&validForSource(item.url,source));if(rss.length)return rss.slice(0,maxCandidatesPerSource)", "})).filter(item=>item.url&&item.title);if(rss.length)return rss.slice(0,maxCandidatesPerSource)", 1)
# Make discovery produce image candidates even when page candidates are empty.
old = "const sourceResults=await Promise.all(sourceIds.map(id=>searchSource(term,sourceDefinitions[id],fetchImpl)));const candidates=[];const seen=new Set();sourceResults.flat().forEach(item=>{if(item.url&&!seen.has(item.url)){seen.add(item.url);candidates.push(item)}});const pages=await Promise.all(candidates.slice(0,Math.max(limit*2,8)).map(async candidate=>{try{return{candidate,page:await fetchText(candidate.url,fetchImpl)}}catch{return{candidate,page:null}}}));const products=[];"
new = "const sourceResults=await Promise.all(sourceIds.map(id=>searchSource(term,sourceDefinitions[id],fetchImpl)));const candidates=[];const seen=new Set();sourceResults.flat().forEach(item=>{if(item.url&&!seen.has(item.url)){seen.add(item.url);candidates.push(item)}});const imageCandidates=await Promise.all(sourceIds.map(id=>searchImages(term,sourceDefinitions[id],fetchImpl)));imageCandidates.flat().forEach(item=>{if(item?.pageUrl&&!seen.has(item.pageUrl)){seen.add(item.pageUrl);candidates.push({url:item.pageUrl,title:item.title||term,description:`Imagem encontrada para ${term}`,image:item.imageUrl})}});const pages=await Promise.all(candidates.slice(0,Math.max(limit*3,12)).map(async candidate=>{try{return{candidate,page:await fetchText(candidate.url,fetchImpl)}}catch{return{candidate,page:null}}}));const products=[];"
if old not in text: raise SystemExit('public discovery main target missing')
text = text.replace(old,new,1)
old = "if(!product?.image){const imageQuery=`${item.candidate.title||term} ${source.domain?'site:'+source.domain:''}`;const imageUrls=await searchImages(imageQuery,source,fetchImpl);product=extractProduct(item.page?.text||'',item.page?.url||item.candidate.url,source,{title:item.candidate.title,description:item.candidate.description,url:item.candidate.url,image:imageUrls[0]||null,method:'public-search-fallback'});if(product&&imageUrls.length)product.images=imageUrls.slice(0,8)}if(!product?.image)continue;const key=product.name.toLowerCase();if(productKeys.has(key))continue;productKeys.add(key);products.push(product);if(products.length>=limit)break}"
new = "if(!product?.image){const imageQuery=`${item.candidate.title||term}`;const imageResults=await searchImages(imageQuery,source,fetchImpl);const imageUrls=imageResults.map(result=>result.imageUrl).filter(Boolean);product=extractProduct(item.page?.text||'',item.page?.url||item.candidate.url,source,{title:item.candidate.title,description:item.candidate.description,url:item.candidate.url,image:item.candidate.image||imageUrls[0]||null,method:'public-search-fallback'});if(product&&imageUrls.length)product.images=[product.image,...imageUrls.filter(item=>item!==product.image).slice(0,7)]}if(!product?.image)continue;const ai=await analyzeProductWithOpenAI(product,term);const enriched=ai?mergeAiProduct(product,ai):product;const key=enriched.name.toLowerCase();if(productKeys.has(key))continue;productKeys.add(key);products.push(enriched);if(products.length>=limit)break}"
if old not in text: raise SystemExit('public discovery product loop target missing')
text = text.replace(old,new,1)
text = text.replace("return{products,warnings,usedAi:false,discoveryMethod:'fast-public-source-first-with-image-fallback'}", "return{products,warnings,usedAi:products.some(product=>product.sourceMetadata?.aiProvider==='openai'),discoveryMethod:'public-search-plus-openai-research'}", 1)
p.write_text(text)

# 2) URL import: use OpenAI web research when TikTok blocks the page, then recover an actual image through public image search.
p = Path('server/genericProductImport.js')
text = p.read_text()
if "import { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'" not in text:
    text = text.replace("import { discoverPublicProducts } from './publicDiscoveryFast.js'", "import { discoverPublicProducts } from './publicDiscoveryFast.js'\nimport { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'", 1)
old = "if(!name&&!images.length&&/shop\\.tiktok\\.com$/i.test(parsed.hostname)){const fallback=await fallbackTikTokImport(parsed.href);if(fallback)return{ok:true,product:fallback,warnings:['A página do TikTok Shop bloqueou parte dos dados diretos; os dados foram recuperados por pesquisa pública.'],requiresManual:false}}"
new = "if(/shop\\.tiktok\\.com$/i.test(parsed.hostname)){const seed=normalizeProduct({name,category,price,originalPrice,currency,image:images[0]||null,images,description,url:resolvedUrl,source:productSources.tiktokShop,status:'Em análise',sourceMetadata:{type:'tiktok-url-import',url:parsed.href}});const ai=await analyzeProductWithOpenAI(seed,`TikTok Shop URL: ${parsed.href}`);const enriched=ai?mergeAiProduct(seed,ai):null;if(enriched?.name&&enriched?.image)return{ok:true,product:enriched,warnings:['Dados recuperados e conferidos com pesquisa web por IA.'],requiresManual:false};const fallback=await fallbackTikTokImport(parsed.href);if(fallback){const fallbackAi=await analyzeProductWithOpenAI(fallback,`TikTok Shop URL: ${parsed.href}`);const finalProduct=fallbackAi?mergeAiProduct(fallback,fallbackAi):fallback;return{ok:true,product:finalProduct,warnings:['O TikTok Shop bloqueou parte dos dados diretos; os dados foram recuperados por pesquisa pública + IA.'],requiresManual:false}}}"
if old not in text: raise SystemExit('TikTok fallback target missing')
text=text.replace(old,new,1)
# Always enrich successful imports when fields are incomplete or score is weak.
old = "const product=normalizeProduct({id:`url-${Buffer.from(resolvedUrl).toString('base64url').slice(0,32)}`,name:name||'Produto importado'"
new = "let product=normalizeProduct({id:`url-${Buffer.from(resolvedUrl).toString('base64url').slice(0,32)}`,name:name||'Produto importado'"
text=text.replace(old,new,1)
old = "const missingFields=['image','description','price','category'].filter(field=>!product[field]||product[field]==='Não identificada')"
new = "const ai=await analyzeProductWithOpenAI(product,`Importação de produto pela URL ${resolvedUrl}`);if(ai)product=mergeAiProduct(product,ai);const missingFields=['image','description','price','category'].filter(field=>!product[field]||product[field]==='Não identificada')"
if old not in text: raise SystemExit('generic enrichment target missing')
text=text.replace(old,new,1)
p.write_text(text)

# 3) Image references: use Responses API image generation instead of the brittle multipart edits call.
p = Path('server/mediaHandlers.js')
text = p.read_text()
start = text.find('async function generateOpenAiImageWithReferences(')
end = text.find('\n\n\nfunction normalizeMimeType', start)
if start < 0 or end < 0: raise SystemExit('media reference function boundaries missing')
replacement = '''async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const imageModel = env.OPENAI_REFERENCE_IMAGE_MODEL || 'gpt-image-2.5-sunburst'
    const content = [{ type: 'input_text', text: `${concept.prompt}\\n\\nUse as referências visuais: preserve a identidade visual do produto e, quando houver referência de modelo, preserve traços gerais de identidade e naturalidade. Varie cenário, roupa, pose e enquadramento conforme o conceito.` }]
    for (const reference of references.slice(0, 3)) {
      content.push({ type: 'input_image', image_url: `data:${reference.mimeType};base64,${reference.data}` })
    }
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OPENAI_IMAGE_REASONING_MODEL || 'gpt-5.6-luna',
        input: [{ role: 'user', content }],
        tools: [{ type: 'image_generation', model: imageModel, action: 'generate', size: getImageSize(env), quality: 'medium', output_format: 'png' }],
      }),
      signal: controller.signal,
    })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_REFERENCE_IMAGE_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const imageCall = (Array.isArray(data?.output) ? data.output : []).find(item => item?.type === 'image_generation_call' && item?.result)
    const image = buildImageResponse(concept, { b64_json: imageCall?.result }, imageModel)
    if (!image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}'''
text = text[:start] + replacement + text[end:]
text = text.replace("const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)", "const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 3)", 1)
p.write_text(text)

# 4) Visual generation UX: hide technical provider details, add a real copy confirmation, and make another-version errors local to the card.
p = Path('src/components/VisualConceptsPanel.jsx')
text = p.read_text()
text = text.replace("const [generationStatus, setGenerationStatus] = useState(generationStatuses.idle)", "const [generationStatus, setGenerationStatus] = useState(generationStatuses.idle)\n  const [copyNotice, setCopyNotice] = useState('')", 1)
old = "await navigator.clipboard?.writeText(text)\n      setError('')\n      setGenerationStatus(generationStatuses.generated)"
new = "if (!navigator.clipboard?.writeText) throw new Error('clipboard_unavailable')\n      await navigator.clipboard.writeText(text)\n      setError('')\n      setCopyNotice('Prompt copiado!')\n      window.setTimeout(() => setCopyNotice(''), 2200)\n      setGenerationStatus(generationStatuses.generated)"
if old not in text: raise SystemExit('copy handler target missing')
text=text.replace(old,new,1)
old = "<span>{providerMode === 'api' ? 'Provider OpenAI ativo via endpoint do servidor.' : 'Provider mock ativo para demonstração local.'}</span>\n          <span>Workspace: {workspaceId} • Provider: {providerContext.providerId} • Model: {providerContext.model}</span>\n          <span>Fidelidade: produto selecionado + {(model?.references || []).filter(reference => typeof reference !== 'string' && (reference?.src || reference?.url || reference?.imageUrl)).length} referência(s) visuais da modelo.</span>"
new = "<span>Geração real ativa • produto selecionado + {(model?.references || []).filter(reference => typeof reference !== 'string' && (reference?.src || reference?.url || reference?.imageUrl)).length} referência(s) visuais da modelo.</span>"
if old not in text: raise SystemExit('provider metadata target missing')
text=text.replace(old,new,1)
text=text.replace("{generatedSource && (\n                  <div className=\"concept-export-actions\">", "{generatedSource && (\n                  <div className=\"concept-export-actions\">")
old = "<button className=\"secondary\" onClick={() => copyText(concept.promptVersion?.renderedPrompt || concept.prompt)} type=\"button\"><Copy size={15} /> Copiar prompt</button>"
new = "<button className=\"secondary\" onClick={() => copyText(concept.promptVersion?.renderedPrompt || concept.prompt)} type=\"button\"><Copy size={15} /> Copiar prompt</button>{copyNotice && <span className=\"copy-notice\" role=\"status\">✓ {copyNotice}</span>}"
if old not in text: raise SystemExit('copy button target missing')
text=text.replace(old,new,1)
# Reset copy notice on reset.
text=text.replace("setGenerationStatus(generationStatuses.idle)\n    onResetStrategy()", "setGenerationStatus(generationStatuses.idle)\n    setCopyNotice('')\n    onResetStrategy()", 1)
p.write_text(text)

# 5) Search UI: correct proportions, spacing, checkbox alignment, and mobile behavior.
p = Path('src/product-radar-ai.css')
text = p.read_text()
addition = '''
/* Discovery form polish: balanced fields and predictable alignment. */
.product-radar-manager .discovery-controls{grid-template-columns:minmax(0,1.7fr) minmax(150px,.85fr) minmax(120px,.45fr)!important;align-items:end!important;gap:12px!important}
.product-radar-manager .discovery-controls label{min-width:0!important;display:grid!important;gap:7px!important}
.product-radar-manager .discovery-controls input,.product-radar-manager .discovery-controls select{width:100%!important;box-sizing:border-box!important;min-height:48px!important}
.product-radar-manager .discovery-source-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:10px!important}
.product-radar-manager .discovery-source{min-width:0!important;padding:13px!important;display:flex!important;align-items:flex-start!important;gap:10px!important}
.product-radar-manager .discovery-source input{width:18px!important;height:18px!important;min-width:18px!important;margin:2px 0 0!important;accent-color:#b7ff35!important}
.product-radar-manager .discovery-source span{min-width:0!important}
.product-radar-manager .discovery-source strong,.product-radar-manager .discovery-source small{overflow-wrap:anywhere!important}
.product-radar-manager .discovery-submit{min-height:50px!important;margin-top:14px!important}
.product-radar-manager .discovery-results{margin-top:18px!important}
.product-radar-manager .discovery-result-card{grid-template-columns:minmax(210px,.75fr) minmax(0,1.25fr)!important}
.product-radar-manager .discovery-result-body{padding:18px!important}
.copy-notice{display:inline-flex;align-items:center;align-self:center;padding:7px 9px;border-radius:8px;background:#17311f;color:#b7ff35;font-size:12px;font-weight:800}
@media(max-width:900px){.product-radar-manager .discovery-source-grid{grid-template-columns:1fr 1fr!important}.product-radar-manager .discovery-controls{grid-template-columns:1fr 1fr!important}.product-radar-manager .discovery-controls label:first-child{grid-column:1/-1}}
@media(max-width:640px){.product-radar-manager .discovery-source-grid,.product-radar-manager .discovery-controls{grid-template-columns:1fr!important}.product-radar-manager .discovery-controls label:first-child{grid-column:auto}.product-radar-manager .discovery-result-card{grid-template-columns:1fr!important}}
'''
if 'Discovery form polish: balanced fields' not in text: p.write_text(text.rstrip()+addition)

print('product quality patch prepared')
