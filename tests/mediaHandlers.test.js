import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleVideoGeneration } from '../server/mediaHandlers.js'

const env = {
  VIDEO_PROVIDER: 'api',
  GEMINI_API_KEY: 'test-only-key',
  GEMINI_VIDEO_MODEL: 'gemini-omni-1.1-flash',
}

const body = {
  id: 'video-test-v1',
  prompt: 'Mostre o produto em uso.',
  task: 'image_to_video',
  aspectRatio: '9:16',
  resolution: '720p',
  referenceImageSource: 'data:image/png;base64,aGVsbG8=',
  referenceImage: { id: 'image-test' },
  version: 1,
}

afterEach(() => vi.restoreAllMocks())

describe('video backend contract', () => {
  it('normaliza output_video.data sem rede', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      id: 'interaction-test-1',
      status: 'completed',
      output_video: { data: 'AAAA', mime_type: 'video/mp4' },
    }), { status: 200 })))

    const result = await handleVideoGeneration(body, env)

    expect(result.status).toBe(200)
    expect(result.payload.video.status).toBe('COMPLETED')
    expect(result.payload.video.interactionId).toBe('interaction-test-1')
    expect(result.payload.video.videoData).toBe('AAAA')
  })

  it('retorna erro amigavel para quota', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { message: 'quota exceeded' } }), { status: 429 })))

    const result = await handleVideoGeneration(body, env)

    expect(result.status).toBe(502)
    expect(result.payload.error.code).toBe('GEMINI_VIDEO_GENERATION_FAILED')
    expect(result.payload.error.message).toContain('limite de uso')
    expect(result.payload.error.retryable).toBe(true)
  })

  it('rejeita task invalida antes do provider', async () => {
    await expect(handleVideoGeneration({ ...body, task: 'invalid' }, env)).rejects.toThrow('Task de vídeo não permitida')
  })

  it('envia previous_interaction_id para uma edição', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      id: 'interaction-test-2',
      status: 'completed',
      output_video: { data: 'BBBB', mime_type: 'video/mp4' },
    }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await handleVideoGeneration({
      ...body,
      id: 'video-test-v2',
      task: 'edit',
      previousInteractionId: 'interaction-test-1',
      version: 2,
    }, env)
    const sentPayload = JSON.parse(fetchMock.mock.calls[0][1].body)

    expect(sentPayload.previous_interaction_id).toBe('interaction-test-1')
    expect(result.payload.video.previousInteractionId).toBe('interaction-test-1')
    expect(result.payload.video.version).toBe(2)
  })
})
