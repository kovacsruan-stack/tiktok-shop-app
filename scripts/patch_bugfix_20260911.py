from pathlib import Path
import re


def replace_once(path, pattern, replacement, flags=re.S):
    text = Path(path).read_text()
    updated, count = re.subn(pattern, replacement, text, count=1, flags=flags)
    if count:
        Path(path).write_text(updated)
        print(f'patched {path}')
    else:
        print(f'target not found or already patched: {path}')


# 1) Creative plan: use Structured Outputs and tolerate legacy model text safely.
p = Path('server/creativePlan.js')
text = p.read_text()
old = """function parseJson(text) {\n  try { return JSON.parse(text) } catch {}\n  const match = String(text || '').match(/\\{[\\s\\S]*\\}/)\n  if (!match) throw new Error('A OpenAI não retornou um plano JSON válido.')\n  return JSON.parse(match[0])\n}\n"""
new = """function parseJson(text) {\n  const value = String(text || '').trim().replace(/^```(?:json)?\\s*/i, '').replace(/\\s*```$/i, '').trim()\n  if (!value) throw new Error('A OpenAI não retornou um plano JSON válido.')\n  try { return JSON.parse(value) } catch {}\n  let depth = 0\n  let inString = false\n  let escaped = false\n  let start = -1\n  for (let index = 0; index < value.length; index += 1) {\n    const char = value[index]\n    if (escaped) { escaped = false; continue }\n    if (char === '\\\\' && inString) { escaped = true; continue }\n    if (char === '\"') { inString = !inString; continue }\n    if (inString) continue\n    if (char === '{') { if (depth === 0) start = index; depth += 1 }\n    if (char === '}') {\n      depth -= 1\n      if (depth === 0 && start >= 0) {\n        try { return JSON.parse(value.slice(start, index + 1)) } catch {}\n        start = -1\n      }\n    }\n  }\n  throw new Error('A OpenAI retornou um plano em formato inválido.')\n}\n\nconst creativePlanSchema = {\n  type: 'object',\n  additionalProperties: false,\n  properties: {\n    objective: { type: 'string' }, formatId: { type: 'string' }, sceneCount: { type: 'number' },\n    audio: { type: 'string' }, budget: { type: 'string' }, hook: { type: 'string' }, cta: { type: 'string' },\n    rationale: { type: 'string' }, confidence: { type: 'number' }, environment: { type: 'string' }, action: { type: 'string' },\n    visualApproach: { type: 'object', additionalProperties: false, properties: { style: { type: 'string' }, lighting: { type: 'string' }, camera: { type: 'string' }, imageIdeal: { type: 'string' } }, required: ['style','lighting','camera','imageIdeal'] },\n    analysis: { type: 'object', additionalProperties: false, properties: { problem: { type: 'string' }, benefits: { type: 'array', items: { type: 'string' } }, audience: { type: 'string' }, naturalEnvironment: { type: 'string' }, idealApproach: { type: 'string' }, demonstrations: { type: 'array', items: { type: 'string' } } }, required: ['problem','benefits','audience','naturalEnvironment','idealApproach','demonstrations'] },\n  },\n  required: ['objective','formatId','sceneCount','audio','budget','hook','cta','rationale','confidence','environment','action','visualApproach','analysis'],\n}\n"""
if old in text:
    text = text.replace(old, new, 1)
else:
    print('creativePlan parseJson target already changed')
old_body = """      input: prompt,\n      max_output_tokens: 1400,\n"""
new_body = """      input: prompt,\n      text: { format: { type: 'json_schema', name: 'creative_plan', strict: true, schema: creativePlanSchema } },\n      max_output_tokens: 1400,\n"""
if old_body in text:
    text = text.replace(old_body, new_body, 1)
else:
    print('creativePlan request target already changed')
p.write_text(text)


# 2) Product AI: allow the model to inspect an uploaded/manual image or a safe HTTPS product image.
p = Path('server/productAi.js')
text = p.read_text()
old = """function buildInput(product, query = '') {\n  return [\n    {\n      role: 'system',\n      content: `Você é o analista de produtos do Achados em 1 Min. Faça uma análise comercial para criação de conteúdo de curto formato. Nunca invente preço, vendas, avaliações, disponibilidade ou fatos específicos. Se não houver evidência, deixe o campo vazio/0 e reduza a confiança. O score deve refletir evidência real e potencial de conteúdo, não um número padrão. Priorize produtos demonstráveis em vídeo, com benefício claro, problema claro, intenção de compra e possibilidade de diferenciação. Retorne apenas o JSON solicitado.`,\n    },\n    {\n      role: 'user',\n      content: `Consulta: ${query || 'produto'}\\nProduto disponível:\\n${JSON.stringify(product || {}).slice(0, 12000)}\\n\\nPesquise a web quando isso ajudar a confirmar nome, categoria, página, preço e sinais de mercado. Para score, use evidências encontradas e explicite no rationale quando algum sinal estiver apenas estimado.`,\n    },\n  ]\n}\n"""
new = """function buildInput(product, query = '') {\n  const image = String(product?.image || '')\n  const safeProduct = { ...product }\n  if (safeProduct.image?.startsWith('data:')) safeProduct.image = '[imagem enviada como entrada visual]'\n  const content = [{\n    type: 'input_text',\n    text: `Consulta: ${query || 'produto'}\\nProduto disponível:\\n${JSON.stringify(safeProduct).slice(0, 12000)}\\n\\nPesquise a web quando isso ajudar a confirmar nome, categoria, página, preço e sinais de mercado. Se houver imagem, use-a para identificar visualmente o produto. Para score, use evidências encontradas e explicite no rationale quando algum sinal estiver apenas estimado.`,\n  }]\n  if (/^data:image\\/(png|jpeg|webp);base64,/i.test(image)) {\n    content.push({ type: 'input_image', image_url: image })\n  } else if (/^https:\\/\\//i.test(image)) {\n    try {\n      const hostname = new URL(image).hostname.toLowerCase()\n      if (hostname !== 'localhost' && !hostname.endsWith('.local')) content.push({ type: 'input_image', image_url: image })\n    } catch {}\n  }\n  return [\n    { role: 'system', content: `Você é o analista de produtos do Achados em 1 Min. Faça uma análise comercial para criação de conteúdo de curto formato. Nunca invente preço, vendas, avaliações, disponibilidade ou fatos específicos. Se não houver evidência, deixe o campo vazio/0 e reduza a confiança. O score deve refletir evidência real e potencial de conteúdo, não um número padrão. Priorize produtos demonstráveis em vídeo, com benefício claro, problema claro, intenção de compra e possibilidade de diferenciação. Retorne apenas o JSON solicitado.` },\n    { role: 'user', content },\n  ]\n}\n"""
if old in text:
    text = text.replace(old, new, 1)
else:
    print('productAi buildInput target already changed')
p.write_text(text)


# 3) Public discovery: parse Bing image tiles into page+image candidates and fall back to OpenAI web research.
p = Path('server/publicDiscoveryFast.js')
text = p.read_text()
old = "function extractBingImageCandidates(html){const urls=[];const seen=new Set();const patterns=[/\\\"murl\\\":\\\"(https?:[^\\\"\\\\]+)\\\"/g,/murl=([^&\\\"']+)/g];for(const pattern of patterns){let match;while((match=pattern.exec(html))&&urls.length<maxImageCandidates){const url=decode(match[1]);if(!url||seen.has(url)||blockedImage.test(url))continue;try{if(new URL(url).protocol!=='https:')continue}catch{continue}seen.add(url);urls.push(url)}}return urls}"
new = "function extractBingImageCandidates(html){const results=[];const seen=new Set();const tiles=html.match(/<a[^>]+class=[\\\"']iusc[\\\"'][^>]*>/gi)||[];for(const tile of tiles){const raw=tile.match(/\\bm=[\\\"']([^\\\"']+)[\\\"']/i)?.[1];if(!raw)continue;try{const metadata=JSON.parse(decode(raw));const imageUrl=decode(metadata.murl);const pageUrl=decode(metadata.purl);if(!imageUrl||seen.has(imageUrl)||blockedImage.test(imageUrl))continue;if(!/^https:/i.test(imageUrl))continue;seen.add(imageUrl);results.push({imageUrl,pageUrl,title:clean(metadata.t||metadata.title||'')});if(results.length>=maxImageCandidates)break}catch{}}if(results.length)return results;const fallback=[];const pattern=/\\\"murl\\\":\\\"(https?:[^\\\"\\\\]+)\\\"/g;let match;while((match=pattern.exec(html))&&fallback.length<maxImageCandidates){const imageUrl=decode(match[1]);if(imageUrl&&!seen.has(imageUrl)&&/^https:/i.test(imageUrl)&&!blockedImage.test(imageUrl)){seen.add(imageUrl);fallback.push({imageUrl,pageUrl:'',title:''})}}return fallback}"
if old in text:
    text = text.replace(old, new, 1)
else:
    print('Bing image parser target already changed')
old = """  const warnings=products.length?[]:['Nenhum produto público com imagem foi encontrado. Tente termos mais específicos ou mantenha mais de uma fonte selecionada.'];return{products,warnings,usedAi:products.some(product=>product.sourceMetadata?.aiProvider==='openai'),discoveryMethod:'public-search-plus-openai-research'}\n"""
new = """  if (!products.length) {\n    try {\n      const ai = await analyzeProductWithOpenAI({ name: String(query || '').trim(), category: category || 'Todos', description: '', url: '', image: null }, `Encontre um produto real para a consulta: ${term}`)\n      if (ai?.name) {\n        const aiProduct = mergeAiProduct(normalizeProduct({ name: ai.name, category: ai.category || category || 'Não identificada', price: ai.price, currency: ai.currency || 'BRL', image: ai.imageUrl || null, images: ai.imageUrl ? [ai.imageUrl] : [], description: ai.description, url: ai.productUrl || '', source: productSources.web, sourceMetadata: { discoveryMethod: 'openai-web-fallback', discoveredAt: new Date().toISOString() }, status: ai.imageUrl ? 'Imagem encontrada' : 'Analisado pela IA' }), ai)\n        if (aiProduct?.name) products.push(aiProduct)\n      }\n    } catch {}\n  }\n  const warnings=products.length?[]:['Não foi possível pesquisar produtos agora. A busca pública e a pesquisa por IA não retornaram um produto utilizável.'];return{products,warnings,usedAi:products.some(product=>product.sourceMetadata?.aiProvider==='openai'),discoveryMethod:'public-search-plus-openai-research'}\n"""
if old in text:
    text = text.replace(old, new, 1)
else:
    print('discovery fallback target already changed')
p.write_text(text)


# 4) Reference-image generation: use the dedicated image edit endpoint first, with Responses image generation as fallback.
p = Path('server/mediaHandlers.js')
text = p.read_text()
pattern = re.compile(r"async function generateOpenAiImageWithReferences\(concept, env, references\) \{.*?\n\}\n\n\nfunction normalizeMimeType", re.S)
replacement = r'''async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const imageModel = env.OPENAI_REFERENCE_IMAGE_MODEL || env.OPENAI_IMAGE_MODEL || 'gpt-image-2'
  const prompt = `${concept.prompt}\n\nUse as referências visuais. Preserve com máxima fidelidade a identidade visual do produto e, quando houver referência de modelo, preserve os traços gerais da pessoa. Varie apenas cenário, roupa, pose, iluminação e enquadramento conforme o conceito. Não adicione molduras, bordas ou fundos brancos artificiais.`
  let directError = null

  try {
    const form = new FormData()
    form.append('model', imageModel)
    form.append('prompt', prompt.slice(0, 32000))
    form.append('size', getImageSize(env))
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    references.slice(0, 3).forEach((reference, index) => {
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType === 'image/jpeg' ? 'jpg' : reference.mimeType === 'image/webp' ? 'webp' : 'png'}`)
    })
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
    try {
      const response = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form, signal: controller.signal })
      const text = await response.text()
      const data = parseJsonSafely(text)
      if (!response.ok) {
        directError = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível editar a imagem com as referências.' }))
        directError.status = response.status
        directError.code = 'OPENAI_REFERENCE_IMAGE_EDIT_FAILED'
        directError.requestId = response.headers.get('x-request-id') || ''
      } else {
        const item = data?.data?.[0]
        const image = buildImageResponse(concept, item, imageModel)
        if (image.imageData || image.imageUrl) return image
        directError = new Error('A OpenAI não retornou uma imagem válida para as referências.')
      }
    } finally { clearTimeout(timeoutId) }
  } catch (error) {
    directError = error.name === 'AbortError' ? new Error('OpenAI Images: tempo limite excedido ao editar a imagem.', { cause: error }) : error
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
    try {
      const content = [{ type: 'input_text', text: prompt }]
      for (const reference of references.slice(0, 3)) content.push({ type: 'input_image', image_url: `data:${reference.mimeType};base64,${reference.data}` })
      const response = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: env.OPENAI_IMAGE_REASONING_MODEL || 'gpt-5.6-luna', input: [{ role: 'user', content }], tools: [{ type: 'image_generation', model: imageModel, action: 'edit', size: getImageSize(env), quality: 'medium', output_format: 'png' }] }), signal: controller.signal })
      const text = await response.text()
      const data = parseJsonSafely(text)
      if (!response.ok) {
        const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: directError?.message || 'Não foi possível gerar a imagem com as referências.' }))
        error.status = response.status
        error.code = 'OPENAI_REFERENCE_IMAGE_FAILED'
        error.requestId = response.headers.get('x-request-id') || ''
        throw error
      }
      const imageCall = (Array.isArray(data?.output) ? data.output : []).find(item => item?.type === 'image_generation_call' && item?.result)
      const image = buildImageResponse(concept, { b64_json: imageCall?.result }, imageModel)
      if (!image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências.')
      return image
    } finally { clearTimeout(timeoutId) }
  } catch (error) {
    if (directError?.requestId) throw new Error(`${error.message || directError.message} (request ${directError.requestId})`, { cause: error })
    throw error
  }
}

function normalizeMimeType'''
text, count = pattern.subn(replacement, text, count=1)
if count:
    p.write_text(text)
    print('patched reference image generation')
else:
    print('reference generation function target not found')


# 5) ProductManager: add an AI-fill action for manually uploaded images and partial URL imports.
p = Path('src/components/ProductManager.jsx')
text = p.read_text()
text = text.replace("const [catalogQuery,setCatalogQuery]=useState('');const [catalogCategory", "const [catalogQuery,setCatalogQuery]=useState('');const [aiImageLoading,setAiImageLoading]=useState(false);const [catalogCategory", 1)
marker = "  const handleManualSave=()=>{"
handler = """  const analyzeImageWithAi=async()=>{\n    if(!form.image)return setStatus('Envie uma imagem antes de pedir à IA para preencher os dados.');\n    setAiImageLoading(true);setStatus('A IA está analisando a imagem do produto...');\n    try{\n      const response=await fetch('/api/products/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({product:{name:form.name,category:form.category,description:form.description,price:form.price?Number(String(form.price).replace(',','.')):null,url:form.url,image:form.image,benefits:String(form.features||'').split(',').map(item=>item.trim()).filter(Boolean)},query:form.name||'identifique este produto pela imagem'})});\n      const payload=await response.json().catch(()=>null);\n      if(!response.ok||!payload?.product)throw new Error(payload?.error?.message||'Não foi possível analisar a imagem com IA.');\n      const product=normalizeProduct(payload.product);\n      setForm(current=>({...current,name:product.name||current.name,category:product.category&&product.category!=='Não identificada'?product.category:current.category,description:product.description||current.description,price:product.price??current.price,url:product.url||current.url,image:current.image,features:(product.benefits||product.demonstrations||[]).join(', ')}));\n      setStatus('Dados preenchidos pela IA. Revise antes de salvar.');\n    }catch(error){setStatus(error.message||'Não foi possível analisar a imagem com IA.')}finally{setAiImageLoading(false)}\n  }\n\n"""
if marker in text and 'const analyzeImageWithAi=' not in text:
    text=text.replace(marker,handler+marker,1)
else:
    print('ProductManager AI image handler already present')
needle = "</div><button className=\"secondary full\" onClick={()=>fileRef.current?.click()} type=\"button\"><Upload size={16}/> Escolher imagem</button></div><button className=\"primary full\" onClick={handleManualSave}"
replacement = "</div><div className=\"product-image-ai-actions\"><button className=\"secondary\" onClick={()=>fileRef.current?.click()} type=\"button\"><Upload size={16}/> Escolher imagem</button><button className=\"secondary\" onClick={analyzeImageWithAi} disabled={!form.image||aiImageLoading} type=\"button\"><Sparkles size={16}/> {aiImageLoading?'Analisando...':'Preencher com IA'}</button></div></div><button className=\"primary full\" onClick={handleManualSave}"
if needle in text:
    text=text.replace(needle,replacement,1)
else:
    print('ProductManager image action markup target not found')
p.write_text(text)


# 6) ProductManager CSS: compact mobile layout and AI image action styling.
p = Path('src/product-manager.css')
text = p.read_text()
addition = r'''
.product-image-ai-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.product-image-ai-actions button{min-width:0}
@media(max-width:720px){.product-manager,.products-library{width:100%;max-width:100%;min-width:0;overflow-x:hidden}.products-top-actions{grid-template-columns:1fr!important}.discovery-controls{grid-template-columns:1fr!important}.products-catalog-toolbar{grid-template-columns:1fr!important}.product-manager-two-col{grid-template-columns:1fr!important}.product-image-ai-actions{grid-template-columns:1fr}.discovery-result-card{grid-template-columns:1fr!important}.discovery-result-image{min-height:180px!important}.discovery-result-image img{max-height:280px!important}.product-manager-header h2{font-size:24px!important}.product-manager-form{padding-inline:14px!important}}
'''
if 'product-image-ai-actions' not in text:
    p.write_text(text.rstrip()+'\n'+addition)


# 7) Product radar CSS: remove white frames and improve image containment.
p = Path('src/product-radar-ai.css')
text = p.read_text()
text = re.sub(r'(\.discovery-result-image\{[^}]*?)background:\s*#fff;', r'\1background:#0b1410;', text, count=1)
text = re.sub(r'(\.discovery-result-image img\{[^}]*?)background:\s*#fff;', r'\1background:#0b1410;', text, count=1)
if '.discovery-result-image img{object-fit:contain' not in text:
    text += '\n.discovery-result-image img{object-fit:contain;background:#0b1410;display:block}\n'
p.write_text(text)

print('bugfix patch complete')
