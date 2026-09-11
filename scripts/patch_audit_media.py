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
patch('src/components/VisualConceptsPanel.jsx', "          <span>Workspace: {workspaceId} • Provider: {providerContext.providerId} • Model: {providerContext.model}</span>", "          <span>Workspace: {workspaceId} • Provider: {providerContext.providerId} • Model: {providerContext.model}</span>\n          <span>Fidelidade: produto selecionado + {(model?.references || []).filter(reference => typeof reference !== 'string' && (reference?.src || reference?.url || reference?.imageUrl)).length} referência(s) visuais da modelo.</span>")

print('media fidelity patch complete')
