import { beforeEach, describe, expect, it, vi } from 'vitest'

const security = vi.hoisted(() => ({
  authenticateRequest: vi.fn(() => ({ ok: true })),
  enforceRateLimit: vi.fn(() => ({ ok: true })),
  getClientIp: vi.fn(() => 'serverless-test'),
  maxRequestBytes: vi.fn(() => 20 * 1024 * 1024),
}))

vi.mock('./security.js', () => security)

const { authorizeServerless, readJsonRequest } = await import('./serverlessSecurity.js')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('serverlessSecurity', () => {
  it('aplica autenticação e rate limit no mesmo caminho do runtime principal', () => {
    const request = new Request('https://example.com/api/images/generate', {
      headers: { Authorization: 'Bearer test' },
    })

    expect(authorizeServerless(request, '/api/images/generate')).toEqual({ ok: true })
    expect(security.authenticateRequest).toHaveBeenCalled()
    expect(security.enforceRateLimit).toHaveBeenCalledWith('serverless-test', '/api/images/generate')
  })

  it('rejeita payload acima do limite antes de consumir o corpo', async () => {
    security.maxRequestBytes.mockReturnValueOnce(5)
    const request = new Request('https://example.com/api/images/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '6' },
      body: '{"a":1}',
    })

    await expect(readJsonRequest(request)).rejects.toMatchObject({ code: 'REQUEST_TOO_LARGE', status: 413 })
  })

  it('limita o corpo durante o streaming', async () => {
    security.maxRequestBytes.mockReturnValueOnce(5)
    const request = new Request('https://example.com/api/images/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"a":123456}',
    })

    await expect(readJsonRequest(request)).rejects.toMatchObject({ code: 'REQUEST_TOO_LARGE', status: 413 })
  })
})
