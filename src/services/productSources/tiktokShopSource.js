import { productSources } from '../../data/productDomain.js'
import { validateTikTokShopUrl } from './tiktokShopUrl.js'

export const tiktokShopSource = {
  id: productSources.tiktokShop,
  label: 'TikTok Shop',
  canHandle(url = '') {
    return validateTikTokShopUrl(url).valid || /^https?:\/\/shop\.tiktok\.com\//i.test(String(url).trim())
  },
  async importProduct(url) {
    try {
      const response = await fetch('/api/product/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      const result = await response.json()
      return response.ok ? result : {
        ok: false,
        error: result.error || { code: 'TIKTOK_IMPORT_FAILED', message: 'Não foi possível importar este produto.', provider: productSources.tiktokShop, retryable: true },
      }
    } catch {
      return {
        ok: false,
        error: {
          code: 'TIKTOK_IMPORT_UNAVAILABLE',
          message: 'O servidor de importação não está disponível. Inicie a API local para tentar novamente.',
          provider: productSources.tiktokShop,
          retryable: true,
        },
      }
    }
  },
}
