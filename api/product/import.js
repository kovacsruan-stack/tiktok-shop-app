import { extractTikTokProduct } from '../../server/productImport.js'
import { isTikTokShopUrl } from '../../src/services/productSources/tiktokShopUrl.js'
import { authenticateRequest } from '../../server/security.js'

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request) {
  const auth = authenticateRequest({ headers: Object.fromEntries(request.headers.entries()), socket: { remoteAddress: 'serverless' } })
  if (!auth.ok) return jsonResponse({ ok: false, error: { code: auth.code, message: auth.message, retryable: false } }, auth.status)

  try {
    const body = await request.json()
    if (!body?.url) {
      return jsonResponse({ ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } }, 400)
    }

    if (!isTikTokShopUrl(body.url)) {
      return jsonResponse({ ok: false, error: { code: 'UNSUPPORTED_PRODUCT_SOURCE', message: 'Este link não é de um produto TikTok Shop compatível.', provider: 'product-import', retryable: false } }, 400)
    }
    const result = await extractTikTokProduct(body.url)
    return jsonResponse(result, result.ok ? 200 : 400)
  } catch (error) {
    return jsonResponse({ ok: false, error: { code: error.code || 'PRODUCT_IMPORT_ERROR', message: error.message || 'Não foi possível importar o produto.', provider: 'product-import', retryable: true } }, error.status || 500)
  }
}
