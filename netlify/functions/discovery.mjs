import { discoverProducts, discoverySources } from '../../server/discoveryEngine.js'

export default async request => {
  if (request.method !== 'POST') {
    return Response.json({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST para pesquisar produtos.' } }, { status: 405 })
  }

  try {
    const body = await request.json()
    const result = await discoverProducts({
      query: body?.query,
      sources: Array.isArray(body?.sources) ? body.sources : ['tiktok', 'shopee'],
      category: body?.category || 'Todos',
      limit: body?.limit || 8,
    })
    return Response.json(result, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return Response.json({
      ok: false,
      error: {
        code: error.code || 'DISCOVERY_ERROR',
        message: error.message || 'Não foi possível pesquisar produtos agora.',
        retryable: true,
      },
    }, { status: error.status || 500 })
  }
}

export const config = { path: '/api/discovery' }

export { discoverySources }
