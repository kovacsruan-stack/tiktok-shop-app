import { describe, expect, it, vi } from 'vitest'
import { fetchExternalImage } from './externalImageFetch.js'

vi.mock('./externalUrlSecurity.js', () => ({
  assertSafeExternalUrlResolved: vi.fn(async value => new URL(value)),
}))

describe('fetchExternalImage', () => {
  it('rejects a response larger than the configured limit while streaming', async () => {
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
      headers: new Headers(),
    })))

    await expect(fetchExternalImage('https://example.com/image.png', { maxBytes: 5 }))
      .rejects.toThrow(/tamanho máximo/i)
    expect(cancel).toHaveBeenCalled()
  })

  it('uses redirect:error so validated destinations cannot silently redirect', async () => {
    const bytes = new Uint8Array([1, 2, 3])
    const reader = {
      read: vi.fn().mockResolvedValueOnce({ done: false, value: bytes }).mockResolvedValueOnce({ done: true }),
      cancel: vi.fn(),
      releaseLock: vi.fn(),
    }

    const fetchMock = vi.fn(async () => ({
      ok: true,
      body: { getReader: () => reader },
      headers: new Headers(),
    }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchExternalImage('https://example.com/image.png', { maxBytes: 10 })

    expect(Buffer.from(result)).toEqual(Buffer.from(bytes))
    expect(fetchMock).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({ redirect: 'error' }))
  })
})
