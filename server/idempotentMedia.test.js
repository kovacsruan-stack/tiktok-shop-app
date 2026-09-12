import { beforeEach, describe, expect, it } from 'vitest'
import { clearIdempotencyStore } from './idempotency.js'
import { runIdempotentMedia } from './idempotentMedia.js'

describe('runIdempotentMedia', () => {
  beforeEach(() => clearIdempotencyStore())

  it('reutiliza a resposta da mesma chave sem executar o handler novamente', async () => {
    let calls = 0
    const request = { headers: { 'idempotency-key': 'media-123' } }
    const handler = async () => {
      calls += 1
      return { status: 200, payload: { ok: true, id: calls } }
    }

    await expect(runIdempotentMedia(request, 'image', handler)).resolves.toMatchObject({ replayed: false, status: 200, payload: { id: 1 } })
    await expect(runIdempotentMedia(request, 'image', handler)).resolves.toMatchObject({ replayed: true, status: 200, payload: { id: 1 } })
    expect(calls).toBe(1)
  })

  it('separa chaves iguais por tipo de mídia', async () => {
    let calls = 0
    const request = { headers: { 'idempotency-key': 'same-key' } }
    const handler = async () => ({ status: 200, payload: { id: ++calls } })

    await runIdempotentMedia(request, 'image', handler)
    await runIdempotentMedia(request, 'video', handler)
    expect(calls).toBe(2)
  })

  it('não armazena respostas 5xx para permitir uma nova tentativa', async () => {
    let calls = 0
    const request = { headers: { 'idempotency-key': 'retryable' } }
    const handler = async () => ({ status: calls++ === 0 ? 503 : 200, payload: { attempt: calls } })

    await expect(runIdempotentMedia(request, 'video', handler)).resolves.toMatchObject({ status: 503, replayed: false })
    await expect(runIdempotentMedia(request, 'video', handler)).resolves.toMatchObject({ status: 200, replayed: false })
    expect(calls).toBe(2)
  })

  it('não aplica cache quando a requisição não envia chave', async () => {
    let calls = 0
    const request = { headers: {} }
    const handler = async () => ({ status: 200, payload: { id: ++calls } })

    await runIdempotentMedia(request, 'image', handler)
    await runIdempotentMedia(request, 'image', handler)
    expect(calls).toBe(2)
  })
})
