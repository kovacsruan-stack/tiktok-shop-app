from pathlib import Path

path = Path('server/mediaHandlers.js')
text = path.read_text()
old_start = "async function generateOpenAiImageWithReferences(concept, env, references) {"
start = text.index(old_start)
end = text.index("\nfunction normalizeMimeType", start)
new = r'''async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const imageModel = env.OPENAI_REFERENCE_IMAGE_MODEL || env.OPENAI_IMAGE_MODEL || 'gpt-image-2'
  const prompt = `${concept.prompt}\n\nUse as referências visuais. Preserve com máxima fidelidade a identidade visual do produto e, quando houver referência de modelo, preserve os traços gerais da pessoa. Varie apenas cenário, roupa, pose, iluminação e enquadramento conforme o conceito. Não adicione molduras, bordas ou fundos brancos artificiais.`
  const safeReferences = references.slice(0, 3)
  let lastError = null

  const callEdit = async (fieldName) => {
    const form = new FormData()
    form.append('model', imageModel)
    form.append('prompt', prompt.slice(0, 32000))
    form.append('size', getImageSize(env))
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    safeReferences.forEach((reference, index) => {
      const extension = reference.mimeType === 'image/jpeg' ? 'jpg' : reference.mimeType === 'image/webp' ? 'webp' : 'png'
      form.append(fieldName, new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${extension}`)
    })

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
    try {
      const response = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: controller.signal,
      })
      const text = await response.text()
      const data = parseJsonSafely(text)
      if (!response.ok) {
        const providerMessage = data?.error?.message || data?.error?.details || ''
        const error = new Error(providerMessage || createFriendlyProviderError({
          provider: 'OpenAI Images',
          status: response.status,
          body: data,
          fallbackMessage: 'Não foi possível editar a imagem com as referências.',
        }))
        error.status = response.status
        error.code = 'OPENAI_REFERENCE_IMAGE_EDIT_FAILED'
        error.requestId = response.headers.get('x-request-id') || ''
        throw error
      }
      const item = data?.data?.[0]
      const image = buildImageResponse(concept, item, imageModel)
      if (image.imageData || image.imageUrl) return image
      throw new Error('A OpenAI não retornou uma imagem válida para as referências.')
    } finally {
      clearTimeout(timeoutId)
    }
  }

  try {
    return await callEdit('image')
  } catch (error) {
    lastError = error.name === 'AbortError'
      ? new Error('OpenAI Images: tempo limite excedido ao editar a imagem.', { cause: error })
      : error
  }

  if (safeReferences.length > 1) {
    try {
      return await callEdit('image[]')
    } catch (error) {
      lastError = error.name === 'AbortError'
        ? new Error('OpenAI Images: tempo limite excedido ao editar a imagem.', { cause: error })
        : error
    }
  }

  const detail = lastError?.message || 'Não foi possível gerar a imagem com as referências.'
  throw new Error(detail, { cause: lastError })
}
'''
text = text[:start] + new + text[end:]
path.write_text(text)

# Keep the project state in sync with the implementation decision.
state = Path('docs/PROJECT_STATE.md')
state_text = state.read_text()
entry = '''\n### Correção da geração de imagens com referências — 11/09/2026\n\n- Identificado em produção o erro `OpenAI Images: payload ou prompt inválido` na tela de Conceitos Visuais.\n- A implementação anterior tentava primeiro `/v1/images/edits` e depois um caminho alternativo pela Responses API com `image_generation`/`action: edit`. Esse segundo caminho adicionava complexidade desnecessária ao fluxo de edição.\n- A geração com referências foi simplificada para usar diretamente o endpoint oficial `/v1/images/edits` com `multipart/form-data`, que é o fluxo apropriado para edição/referências do GPT-Image-2.\n- O backend agora tenta primeiro múltiplos campos `image` e, se necessário, repete com `image[]`, mantendo até 3 referências por geração.\n- O erro do provider agora preserva a mensagem retornada pela OpenAI quando disponível, facilitando diagnóstico sem expor a API key.\n- O fallback via Responses API foi removido desse caminho para evitar payload incompatível.\n- Arquivo afetado: `server/mediaHandlers.js`.\n- Script de aplicação: `scripts/patch_openai_image_edit_fix_20260911.py`.\n- Próximo passo: validar uma geração real com produto + modelo após o deploy do Render e confirmar que as 3 prévias são produzidas sem erro.\n'''
marker = '\n## Estado atual\n'
if '### Correção da geração de imagens com referências — 11/09/2026' not in state_text:
    state_text = state_text.replace(marker, entry + marker)
state.write_text(state_text)
