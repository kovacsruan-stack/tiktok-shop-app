import { describe, expect, it, vi } from 'vitest'

vi.mock('./externalUrlSecurity.js', () => ({
  assertSafeExternalUrlResolved: vi.fn(async value => new URL(String(value))),
}))

import { extractTikTokProduct } from './productImport.js'

const finalUrl = 'https://shop.tiktok.com/us/pdp/1732562784956617651'
const productHtml = `<!doctype html><html><head>
<meta property="og:title" content="Vestido Viral Premium">
<meta property="og:description" content="Vestido leve e confortável">
<meta property="og:image" content="https://cdn.example.com/product.jpg">
<script type="application/ld+json">{"@type":"Product","name":"Vestido Viral Premium","image":["https://cdn.example.com/product.jpg"],"offers":{"price":"79.90","priceCurrency":"BRL"}}</script>
</head></html>`

describe('TikTok product import', () => {
  it('resolves a vt.tiktok.com short link before extracting product data', async () => {
    const calls = []
    const fetchImpl = async (input, options = {}) => {
      calls.push(String(input))
      if (String(input).startsWith('https://vt.tiktok.com/')) {
        return { ok: true, status: 200, url: finalUrl, text: async () => '' }
      }
      expect(String(input)).toBe(finalUrl)
      expect(options.redirect).toBe('error')
      return { ok: true, status: 200, url: finalUrl, text: async () => productHtml }
    }

    const result = await extractTikTokProduct('https://vt.tiktok.com/ZS9SHx1VpS4W7-vHkQL/', fetchImpl)
    expect(result.ok).toBe(true)
    expect(result.product.name).toBe('Vestido Viral Premium')
    expect(result.product.price).toBe(79.9)
    expect(result.product.sourceMetadata.resolvedUrl).toBe(finalUrl)
    expect(result.product.sourceMetadata.productId).toBe('1732562784956617651')
    expect(calls).toHaveLength(2)
  })

  it('keeps incomplete imports honest instead of inventing price or image', async () => {
    const fetchImpl = async () => ({ ok: true, status: 200, url: finalUrl, text: async () => '<html><head><meta property="og:title" content="Produto real"></head></html>' })
    const result = await extractTikTokProduct(finalUrl, fetchImpl)
    expect(result.ok).toBe(true)
    expect(result.product.name).toBe('Produto real')
    expect(result.product.price).toBeNull()
    expect(result.product.image).toBeNull()
    expect(result.requiresManual).toBe(true)
  })
})
