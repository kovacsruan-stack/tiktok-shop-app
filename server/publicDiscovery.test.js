import { describe, expect, it } from 'vitest'
import { discoverPublicProducts } from './publicDiscovery.js'

const productHtml = `<!doctype html><html><head>
<meta property="og:title" content="Vestido Viral Premium">
<meta property="og:description" content="Vestido leve e confortável para uso diário">
<meta property="og:image" content="https://cdn.example.com/product.jpg">
<script type="application/ld+json">{"@type":"Product","name":"Vestido Viral Premium","image":["https://cdn.example.com/product.jpg"],"description":"Vestido leve e confortável para uso diário","category":"Vestidos","offers":{"price":"79.90","priceCurrency":"BRL"},"aggregateRating":{"ratingValue":"4.8","reviewCount":"120"}}</script>
</head><body>Produto</body></html>`

function mockFetch(routes) {
  return async input => {
    const url = String(input)
    const route = routes.find(item => url.includes(item.match))
    if (!route) throw new Error(`Unexpected URL: ${url}`)
    return new Response(route.body, { status: route.status || 200, headers: { 'content-type': route.contentType || 'text/html' } })
  }
}

describe('public discovery', () => {
  it('finds a TikTok product from an indexed PDP result', async () => {
    const fetchImpl = mockFetch([
      { match: 'bing.com/search?', contentType: 'application/rss+xml', body: '<rss><channel><item><title>Vestido Viral</title><link>https://shop.tiktok.com/us/pdp/1732562784956617651</link></item></channel></rss>' },
      { match: 'shop.tiktok.com/us/pdp/1732562784956617651', body: productHtml },
    ])
    const result = await discoverPublicProducts({ query: 'Vestido Viral', sources: ['tiktok'], limit: 3 }, fetchImpl)
    expect(result.products).toHaveLength(1)
    expect(result.products[0].name).toBe('Vestido Viral Premium')
    expect(result.products[0].price).toBe(79.9)
    expect(result.products[0].image).toContain('product.jpg')
  })

  it('does not create fake products when the search has no usable result', async () => {
    const fetchImpl = mockFetch([
      { match: 'bing.com/search?', contentType: 'application/rss+xml', body: '<rss><channel></channel></rss>' },
      { match: 'duckduckgo.com', body: '<html><body>nothing useful</body></html>' },
    ])
    const result = await discoverPublicProducts({ query: 'produto inexistente', sources: ['tiktok'], limit: 3 }, fetchImpl)
    expect(result.products).toHaveLength(0)
    expect(result.warnings[0]).toContain('Nenhum produto público')
  })

  it('supports multiple sources without leaking results from another domain', async () => {
    const fetchImpl = mockFetch([
      { match: 'bing.com/search?', contentType: 'application/rss+xml', body: '<rss><channel><item><title>Produto</title><link>https://shop.tiktok.com/us/pdp/1732562784956617651</link></item></channel></rss>' },
      { match: 'shop.tiktok.com/us/pdp/1732562784956617651', body: productHtml },
    ])
    const result = await discoverPublicProducts({ query: 'Produto', sources: ['shopee', 'tiktok'], limit: 3 }, fetchImpl)
    expect(result.products.every(product => product.url.includes('shop.tiktok.com'))).toBe(true)
  })
})
