const TIKTOK_SHOP_HOST = 'shop.tiktok.com'
const TIKTOK_SHORT_HOSTS = ['vt.tiktok.com', 'vm.tiktok.com']

function parseUrl(value) {
  try {
    return new URL(String(value || '').trim())
  } catch {
    return null
  }
}

export function isTikTokShopUrl(value) {
  const parsed = parseUrl(value)
  return Boolean(parsed && ['http:', 'https:'].includes(parsed.protocol) && parsed.hostname.toLowerCase() === TIKTOK_SHOP_HOST)
}

export function isTikTokShortUrl(value) {
  const parsed = parseUrl(value)
  return Boolean(parsed && ['http:', 'https:'].includes(parsed.protocol) && TIKTOK_SHORT_HOSTS.includes(parsed.hostname.toLowerCase()))
}

export function extractTikTokProductId(value) {
  const parsed = parseUrl(value)
  if (!parsed || (!isTikTokShopUrl(value) && !isTikTokShortUrl(value))) return ''

  const segments = parsed.pathname.split('/').filter(Boolean)
  const productId = [...segments].reverse().find(segment => /^\d{8,}$/.test(segment))
  return productId || ''
}

export function detectTikTokShopUrlType(value) {
  const parsed = parseUrl(value)
  if (!parsed) return 'invalid'
  if (isTikTokShortUrl(value)) return 'short'
  if (!isTikTokShopUrl(value)) return 'invalid'

  const segments = parsed.pathname.split('/').filter(Boolean)
  if (segments[1] === 'pdp') return extractTikTokProductId(value) ? 'product' : 'product_without_id'
  return segments[0] === 'br' ? 'shop' : 'shop_other_region'
}

export function validateTikTokShopUrl(value) {
  const normalizedUrl = String(value || '').trim()
  if (!isTikTokShopUrl(normalizedUrl) && !isTikTokShortUrl(normalizedUrl)) {
    return { valid: false, error: 'Esse link não parece ser da TikTok Shop.' }
  }

  const type = detectTikTokShopUrlType(normalizedUrl)
  if (type === 'short') {
    return {
      valid: true,
      url: normalizedUrl,
      productId: extractTikTokProductId(normalizedUrl),
      country: '',
      type,
    }
  }

  if (type !== 'product') {
    return { valid: false, error: 'Cole um link de produto da TikTok Shop com o ID do produto.' }
  }

  return {
    valid: true,
    url: normalizedUrl,
    productId: extractTikTokProductId(normalizedUrl),
    country: new URL(normalizedUrl).pathname.split('/').filter(Boolean)[0] || '',
    type,
  }
}
