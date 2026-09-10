import { productSources } from '../../data/productDomain.js'

export const tiktokShopSource = {
  id: productSources.tiktokShop,
  label: 'TikTok Shop',
  canHandle(url = '') {
    return /(^|\.)tiktok\.com\//i.test(String(url).trim())
  },
  async importProduct() {
    return {
      ok: false,
      error: {
        code: 'TIKTOK_IMPORT_NOT_AVAILABLE',
        message: 'Não conseguimos ler automaticamente esta página. A importação do TikTok não está conectada nesta versão.',
        provider: productSources.tiktokShop,
        retryable: false,
      },
    }
  },
}
