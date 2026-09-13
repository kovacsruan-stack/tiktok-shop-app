import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let tempDir
let providerSecrets

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ruan-provider-'))
  vi.stubEnv('PROVIDER_SECRET_KEY', 'x'.repeat(32))
  vi.stubEnv('PROVIDER_SECRET_DATA_DIR', tempDir)
  vi.stubEnv('REDIS_URL', '')
  globalThis.fetch = vi.fn()
  vi.resetModules()
  providerSecrets = await import('../server/providerSecrets.js')
})

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  await fs.rm(tempDir, { recursive: true, force: true })
})

describe('provider secrets', () => {
  it('valida a chave antes de persistir', async () => {
    globalThis.fetch.mockResolvedValueOnce(new Response('{}', { status: 401 }))
    await expect(providerSecrets.setProviderSecret('openai', 'invalid-key')).rejects.toMatchObject({ code: 'PROVIDER_AUTH_ERROR', status: 401 })
    await expect(fs.access(path.join(tempDir, 'provider-secrets.enc'))).rejects.toThrow()
  })

  it('persiste apenas depois de uma validação bem-sucedida', async () => {
    globalThis.fetch.mockResolvedValueOnce(new Response('{}', { status: 200 }))
    await providerSecrets.setProviderSecret('openai', 'valid-key')
    const listed = await providerSecrets.listProviderSecrets()
    expect(listed.find(item => item.id === 'openai')).toMatchObject({ configured: true, source: 'encrypted-store' })
  })
})
