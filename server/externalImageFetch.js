import { assertSafeExternalUrlResolved } from './externalUrlSecurity.js'

async function fetchExternalImageInternal(url, { maxBytes, timeoutMs = 30000 } = {}) {
  const safeUrl = await assertSafeExternalUrlResolved(url)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(safeUrl, { redirect: 'error', signal: controller.signal })
    if (!response.ok) {
      throw new Error(`Não foi possível baixar a imagem aprovada (HTTP ${response.status}).`)
    }

    const contentLength = Number(response.headers.get('content-length') || 0)
    if (maxBytes && contentLength > maxBytes) {
      throw new Error('A referência visual excede o tamanho máximo permitido.')
    }

    let bytes
    if (!response.body) {
      bytes = Buffer.from(await response.arrayBuffer())
      if (maxBytes && bytes.length > maxBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    } else {
      const reader = response.body.getReader()
      const chunks = []
      let total = 0
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          total += value.byteLength
          if (maxBytes && total > maxBytes) {
            await reader.cancel()
            throw new Error('A referência visual excede o tamanho máximo permitido.')
          }
          chunks.push(Buffer.from(value))
        }
      } finally {
        reader.releaseLock()
      }
      bytes = Buffer.concat(chunks)
    }

    return { bytes, mimeType: response.headers.get('content-type') || 'image/png', url: safeUrl.href }
  } finally {
    clearTimeout(timeoutId)
  }
}

export async function fetchExternalImage(url, options = {}) {
  const { bytes } = await fetchExternalImageInternal(url, options)
  return bytes
}

export async function fetchExternalImageWithMetadata(url, options = {}) {
  return fetchExternalImageInternal(url, options)
}
