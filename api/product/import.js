import { extractTikTokProduct } from '../../server/productImport.js'

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status })
}

export async function POST(request) {
  try {
    const body = await request.json()
    if (!body?.url) {
      return jsonResponse({ ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } }, 400)
    }

    const result = await extractTikTokProduct(body.url)
    return jsonResponse(result, result.ok ? 200 : 400)
  } catch (error) {
    return jsonResponse({ ok: false, error: { code: error.code || 'PRODUCT_IMPORT_ERROR', message: error.message || 'Não foi possível importar o produto.', provider: 'product-import', retryable: true } }, error.status || 500)
  }
}
