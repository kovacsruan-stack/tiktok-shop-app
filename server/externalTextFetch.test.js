import { describe, expect, it, vi } from 'vitest'

const { safeUrl } = vi.hoisted(() => ({
  safeUrl: vi.fn(async value => new URL(String(value || 'https://example.com/start'))),
}))

vi.mock('./externalUrlSecurity.js', () => ({
  assertSafeExternalUrlResolved: safeUrl,
}))

const { fetchExternalText } = await import('./externalTextFetch.js')

function response({ status = 200, body = '', location = '', url = 'https://example.com/final' } = {}) {
  const bytes = new TextEncoder().encode(body)
  return {
    status,
    ok: status >= 200 && status < 300,
    url,
    headers: {
      get(name) {
        if (name === 'location') return location
        if (name === 'content-length') return String(bytes.byteLength)
        return null
      },
    },
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(bytes)
        controller.close()
      },
    }),
  }
}

describe('fetchExternalText', () => {
  it('revalida cada redirecionamento e retorna a URL final', async () => {
    safeUrl.mockClear()
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(response({ status: 302, location: '/final', url: 'https://example.com/start' }))
      .mockResolvedValueOnce(response({ body: '<html>ok</html>', url: 'https://example.com/final' }))

    const result = await fetchExternalText('https://example.com/start', { fetchImpl })

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(fetchImpl.mock.calls[0][1].redirect).toBe('error')
    expect(safeUrl).toHaveBeenCalledTimes(2)
    expect(result.url).toBe('https://example.com/final')
    expect(result.text).toContain('ok')
  })

  it('revalida a URL final reportada pela implementação de fetch', async () => {
    safeUrl.mockClear()
    const fetchImpl = vi.fn().mockResolvedValue(response({
      body: '<html>ok</html>',
      url: 'https://example.com/final',
    }))

    const result = await fetchExternalText('https://example.com/start', { fetchImpl })

    expect(safeUrl).toHaveBeenCalledTimes(2)
    expect(result.url).toBe('https://example.com/final')
  })

  it('interrompe respostas maiores que o limite durante o streaming', async () => {
    safeUrl.mockClear()
    const fetchImpl = vi.fn().mockResolvedValue(response({ body: '123456', url: 'https://example.com/large' }))

    await expect(fetchExternalText('https://example.com/large', { fetchImpl, maxBytes: 5 }))
      .rejects.toThrow('excede o tamanho máximo permitido')
  })
})
