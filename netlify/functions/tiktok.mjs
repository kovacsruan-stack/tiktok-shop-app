import { buildTikTokAuthorizationUrl, getTikTokConnectionStatus, handleTikTokCallback } from '../../server/tiktokAuth.js'

function redirectResponse(location) {
  return new Response(null, {
    status: 302,
    headers: { Location: location, 'Cache-Control': 'no-store' },
  })
}

function jsonResponse(status, payload) {
  return Response.json(payload, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export default async (request) => {
  const url = new URL(request.url)
  const path = url.pathname

  try {
    if (request.method === 'GET' && path === '/api/tiktok/authorize') {
      const { url: authorizationUrl } = buildTikTokAuthorizationUrl()
      return redirectResponse(authorizationUrl)
    }

    if (request.method === 'GET' && path === '/api/tiktok/callback') {
      try {
        await handleTikTokCallback({
          code: url.searchParams.get('code'),
          state: url.searchParams.get('state'),
          error: url.searchParams.get('error'),
        })
        return redirectResponse(process.env.TIKTOK_SHOP_SUCCESS_URL || '/?tiktok=connected')
      } catch (error) {
        const failureUrl = new URL(process.env.TIKTOK_SHOP_FAILURE_URL || '/', url.origin)
        failureUrl.searchParams.set('tiktok', 'error')
        failureUrl.searchParams.set('message', error.message || 'Não foi possível conectar o TikTok Shop.')
        return redirectResponse(failureUrl.toString())
      }
    }

    if (request.method === 'GET' && path === '/api/tiktok/status') {
      return jsonResponse(200, { ok: true, connections: await getTikTokConnectionStatus() })
    }

    return jsonResponse(404, { error: 'Rota TikTok Shop não encontrada.' })
  } catch (error) {
    return jsonResponse(error.status || 500, {
      ok: false,
      error: {
        code: error.code || 'TIKTOK_ENDPOINT_ERROR',
        message: error.message || 'Erro na integração TikTok Shop.',
      },
    })
  }
}

export const config = {
  path: '/api/tiktok/*',
}
