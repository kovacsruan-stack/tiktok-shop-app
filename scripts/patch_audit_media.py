from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def patch(path, old, new):
    p = ROOT / path
    text = p.read_text()
    if old not in text:
        print(f'skip {path}: target not found: {old[:100]!r}')
        return
    p.write_text(text.replace(old, new, 1))
    print(f'patched {path}')

patch('src/AppV04.jsx', "  selectedFormat,\n  creationMode,", "  selectedFormat,\n  aiPlanStatus,\n  aiPlanError,\n  creationMode,")
patch('src/AppV04.jsx', "campanhas: <Campaigns selectedProduct={selectedProduct} models={models}", "campanhas: <Campaigns aiPlanStatus={aiPlanStatus} aiPlanError={aiPlanError} selectedProduct={selectedProduct} models={models}")
patch('src/AppV04.jsx', "        {creationModes.find(mode => mode.id === creationMode)?.description}\n      </div>", "        {creationModes.find(mode => mode.id === creationMode)?.description}\n        {creationMode === 'automatic' && <span className=\"ai-plan-status\">{aiPlanStatus === 'loading' ? 'Consultando OpenAI...' : aiPlanStatus === 'ready' ? '✓ Estratégia decidida pela OpenAI' : aiPlanStatus === 'error' ? `⚠ ${aiPlanError}` : 'Aguardando análise da OpenAI'}</span>}\n      </div>")

# Remove accidental duplicate branding lines created by earlier patch passes.
p = ROOT / 'src/AppV04.jsx'
text = p.read_text()
brand_line = '    <div className="home-brand-line"><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div>\n'
while text.count(brand_line) > 1:
    text = text.replace(brand_line, '', 1)
p.write_text(text)
print('normalized home branding')

# Keep product cards visually aligned regardless of description length.
patch('src/AppV04.jsx', '<div className="product-thumb">{image ? <img src={image} alt={product.name} loading="lazy" onError={() => setImageIndex(current => current + 1)} /> : <Package size={30} />}</div>', '<div className="product-thumb">{image ? <img src={image} alt={product.name} loading="lazy" onError={() => setImageIndex(current => current + 1)} /> : <Package size={30} />}</div>')

patch('server/mediaHandlers.js', "const maxImageBytes = 12 * 1024 * 1024", "const maxImageBytes = 12 * 1024 * 1024\nconst maxImageConcepts = 3\nconst maxImagePromptLength = 9000")
patch('server/mediaHandlers.js', "  return concepts\n}\n\nfunction getOpenAiImageModel", "  if (concepts.length > maxImageConcepts) {\n    const error = new Error(`A geração permite no máximo ${maxImageConcepts} conceitos por solicitação.`)\n    error.status = 400\n    error.code = 'TOO_MANY_IMAGE_CONCEPTS'\n    throw error\n  }\n  if (concepts.some(concept => String(concept.prompt || '').length > maxImagePromptLength)) {\n    const error = new Error(`Cada prompt de imagem deve ter no máximo ${maxImagePromptLength} caracteres.`)\n    error.status = 400\n    error.code = 'IMAGE_PROMPT_TOO_LARGE'\n    throw error\n  }\n  return concepts\n}\n\nfunction getOpenAiImageModel")

anchor = "function getImageSize(env) {\n  return env.OPENAI_IMAGE_SIZE || DEFAULT_IMAGE_SIZE\n}\n"
insert = anchor + r'''
function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }
  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const hostname = url.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) throw new Error('Referência visual externa não permitida.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form, signal: controller.signal })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally { clearTimeout(timeoutId) }
}
'''
patch('server/mediaHandlers.js', anchor, insert)
patch('server/mediaHandlers.js', "  const apiKey = env.OPENAI_API_KEY\n  const model = getOpenAiImageModel(env)\n  const size = getImageSize(env)\n  const maxAttempts = 3", "  const references = await loadGenerationReferences(concept)\n  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)\n\n  const apiKey = env.OPENAI_API_KEY\n  const model = getOpenAiImageModel(env)\n  const size = getImageSize(env)\n  const maxAttempts = 3")
patch('server/mediaHandlers.js', "    images = await Promise.all(concepts.map(concept => generateOpenAiImage(concept, env)))", "    images = []\n    for (const concept of concepts) images.push(await generateOpenAiImage(concept, env))")

# Keep a lightweight data URL only for the in-memory app state. This prevents the
# object URL used by the visual gallery from becoming invalid when the gallery
# unmounts while the user enters the storyboard.
patch('src/components/VisualConceptsPanel.jsx', "      return {\n        ...image,\n        imageData: '',\n        b64Json: null,\n        imageUrl: objectUrl,\n        url: objectUrl,\n      }", "      return {\n        ...image,\n        imageData: `data:image/png;base64,${image.b64Json}`,\n        persistableImageUrl: `data:image/png;base64,${image.b64Json}`,\n        b64Json: null,\n        imageUrl: objectUrl,\n        url: objectUrl,\n      }")
patch('src/components/VisualConceptsPanel.jsx', "  const getGeneratedSource = generated => generated?.url || generated?.imageUrl || ''", "  const getGeneratedSource = generated => generated?.url || generated?.imageUrl || generated?.persistableImageUrl || generated?.imageData || ''")

# The previous patch was applied more than once in some runs; keep one fidelity line.
p = ROOT / 'src/components/VisualConceptsPanel.jsx'
text = p.read_text()
fidelity_line = '          <span>Fidelidade: produto selecionado + {(model?.references || []).filter(reference => typeof reference !== \'string\' && (reference?.src || reference?.url || reference?.imageUrl)).length} referência(s) visuais da modelo.</span>\n'
while text.count(fidelity_line) > 1:
    text = text.replace(fidelity_line, '', 1)
p.write_text(text)
print('normalized fidelity metadata')

# Product workspace: make source cards and their checkboxes stable when a source is toggled.
patch('src/product-manager.css', '.discovery-source{display:flex;gap:9px;align-items:flex-start;border:1px solid #213b2f;border-radius:11px;padding:10px;background:#0c1b14;cursor:pointer}', '.discovery-source{display:grid;grid-template-columns:18px minmax(0,1fr);gap:9px;align-items:start;min-width:0;border:1px solid #213b2f;border-radius:11px;padding:10px;background:#0c1b14;cursor:pointer}.discovery-source input{width:16px;height:16px;margin:2px 0 0;accent-color:#a8ff24;flex:0 0 auto}.discovery-source span{min-width:0}')
patch('src/product-manager.css', '.discovery-source input{margin-top:3px;accent-color:#a8ff24}', '.discovery-source input{width:16px;height:16px;margin:2px 0 0;accent-color:#a8ff24}')

# Product cards on the home page: same visual height, concise copy, and a clean
# white stage behind transparent product PNG/WebP images.
with open(ROOT / 'src/styles.css', 'a', encoding='utf-8') as css:
    css.write_text(css.read() + '''\n\n/* Product cards: aligned, clean and image-first. */\n.product-grid{align-items:stretch}.product-card{height:100%}.product-card-main{display:flex;flex-direction:column;width:100%;height:100%;padding:0;background:transparent;color:inherit;text-align:left}.product-thumb{height:180px;min-height:180px;background:#fff;color:#65766d;overflow:hidden}.product-thumb img{display:block;width:100%;height:100%;object-fit:contain;object-position:center}.product-card-body{display:flex;flex-direction:column;flex:1;min-height:0}.product-card-body h3{min-height:44px;line-height:1.28}.product-card-body>p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;min-height:0;max-height:58px}.product-card .score-list{margin-top:auto}.product-card .card-footer{margin-top:14px}\n@media(max-width:900px){.product-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.product-thumb{height:170px;min-height:170px}}\n@media(max-width:640px){.product-grid{grid-template-columns:1fr}.product-thumb{height:200px;min-height:200px}}\n''')
print('appended product card visual polish')

# Add a visible crash-recovery boundary so a malformed storyboard payload cannot
# blank the whole app. The underlying state is also persisted by the fix above.
patch('src/main.jsx', "import React from 'react'\n", "import React from 'react'\n\nclass AppErrorBoundary extends React.Component {\n  constructor(props) {\n    super(props)\n    this.state = { error: null }\n  }\n\n  static getDerivedStateFromError(error) {\n    return { error }\n  }\n\n  componentDidCatch(error) {\n    console.error('Achados em 1 Min render error:', error)\n  }\n\n  render() {\n    if (!this.state.error) return this.props.children\n    return <main className=\"app-error-boundary\"><div><span className=\"eyebrow\">RECUPERAÇÃO</span><h1>Essa etapa encontrou um erro</h1><p>Seu projeto continua salvo. Volte para Produtos ou recarregue esta etapa para continuar.</p><button className=\"primary\" type=\"button\" onClick={() => window.location.reload()}>Recarregar</button></div></main>\n  }\n}\n")
patch('src/main.jsx', "    <AppAccessGate>\n      <App />\n    </AppAccessGate>", "    <AppAccessGate>\n      <AppErrorBoundary>\n        <App />\n      </AppErrorBoundary>\n    </AppAccessGate>")

with open(ROOT / 'src/styles.css', 'a', encoding='utf-8') as css:
    css.write_text(css.read() + '''\n\n.app-error-boundary{min-height:100vh;display:grid;place-items:center;padding:32px;background:var(--bg);color:var(--text)}.app-error-boundary>div{width:min(560px,100%);padding:28px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}.app-error-boundary h1{font-size:30px;line-height:1.05}.app-error-boundary .primary{margin-top:20px}\n''')
print('added app error boundary')

print('media fidelity + storyboard stability patch complete')
