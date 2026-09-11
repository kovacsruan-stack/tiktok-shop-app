import { describe, expect, it, vi } from 'vitest'
import { fetchExternalImageWithMetadata } from './externalImageFetch.js'

vi.mock('./externalUrlSecurity.js', () => ({
  assertSafeExternalUrlResolved: vi.fn(async value => new URL(value)),
}))

describe('external reference image security', () => {
  it('streams the image and enforces the byte limit', async () => {
    const cancel = vi.fn()
    const reader = {
      read: vi.fn()
        .mockResolvedValueOnce({ done: false, value: new Uint8Array(4) })
        .mockResolvedValueOnce({ done: false, value: new Uint8Array(4) }),
      cancel,
      releaseLock: vi.fn(),
    }

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      body: { getReader: () => reader },
      headers: new Headers({ 'content-type': 'image/webp' }),
    })))

    await expect(fetchExternalImageWithMetadata('https://example.com/reference.webp', { maxBytes: 5 }))
      .rejects.toThrow(/tamanho máximo/i)
    expect(cancel).toHaveBeenCalled()
  })

  it('blocks redirects at the fetch layer', async () => {
    const reader = {
      read: vi.fn().mockResolvedValueOnce({ done: true }),
      cancel: vi.fn(),
      releaseLock: vi.fn(),
    }
    const fetchMock = vi.fn(async () => ({
      ok: true,
      body: { getReader: () => reader },
      headers: new Headers({ 'content-type': 'image/png' }),
    }))
    vi.stubGlobal('fetch', fetchMock)

    await fetchExternalImageWithMetadata('https://example.com/reference.png', { maxBytes: 10 })
    expect(fetchMock).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({ redirect: 'error' }))
  })
})
