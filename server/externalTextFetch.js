import { assertSafeExternalUrlResolved } from './externalUrlSecurity.js'

const redirectStatuses = new Set([301, 302, 303, 307, 308])

async function readBodyText(response, maxBytes) {
  if (!response.body) {
    const text = await response.text()
    if (maxBytes && Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error('A resposta externa excede o tamanho máximo permitido.')
    }
    return text
  }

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
        throw new Error('A resposta externa excede o tamanho máximo permitido.')
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }

  return Buffer.concat(chunks).toString('utf8')
}

export async function fetchExternalText(
  url,
  { fetchImpl = fetch, maxBytes = 4 * 1024 * 1024, timeoutMs = 15000, headers = {} } = {},
) {
  let currentUrl = await assertSafeExternalUrlResolved(url)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      const response = await fetchImpl(currentUrl, {
        method: 'GET',
        redirect: 'error',
        signal: controller.signal,
        headers,
      })

      if (redirectStatuses.has(response.status)) {
        if (redirects === 3) throw new Error('Número máximo de redirecionamentos externos excedido.')
        const location = response.headers?.get?.('location') || ''
        if (!location) throw new Error('Redirecionamento externo sem destino válido.')
        currentUrl = await assertSafeExternalUrlResolved(new URL(location, currentUrl).href)
        continue
      }

      const reportedUrl = typeof response.url === 'string' && response.url ? response.url : currentUrl.href
      if (reportedUrl !== currentUrl.href) {
        currentUrl = await assertSafeExternalUrlResolved(reportedUrl)
      }

      const contentLength = Number(response.headers?.get?.('content-length') || 0)
      if (maxBytes && contentLength > maxBytes) {
        throw new Error('A resposta externa excede o tamanho máximo permitido.')
      }

      const text = await readBodyText(response, maxBytes)
      return { response, text, url: currentUrl.href }
    }
  } finally {
    clearTimeout(timeoutId)
  }

  throw new Error('Não foi possível concluir a leitura externa.')
}
