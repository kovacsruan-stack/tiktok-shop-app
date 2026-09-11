import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extractTikTokProduct } from '../server/productImport.js'
import { detectTikTokShopUrlType, extractTikTokProductId, isTikTokShopUrl } from '../src/services/productSources/tiktokShopUrl.js'
import { POST as importProductPost } from '../api/product/import.js'
import { importProductFromUrl } from '../src/services/productSources/productSourceRegistry.js'

const productUrl = 'https://shop.tiktok.com/br/pdp/camisa-feminina-manga-longa-com-botao-social-e-mangas-bufantes-importada/1733465337413732298'
const appAccessToken = 'test-app-access-token'
const authHeaders = { authorization: `Bearer ${appAccessToken}` }

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

beforeEach(() => {
  vi.stubEnv('APP_ACCESS_TOKEN', appAccessToken)
})

describe('TikTok Shop product importer', () => {
  it('valida URL, tipo e ID do produto', () => {
    expect(isTikTokShopUrl(productUrl)).toBe(true)
    expect(detectTikTokShopUrlType(productUrl)).toBe('product')
    expect(extractTikTokProductId(productUrl)).toBe('1733465337413732298')
  })

  it('rejeita domínio diferente e produto sem ID', () => {
    expect(isTikTokShopUrl('https://example.com/br/pdp/item/12345678')).toBe(false)
    expect(detectTikTokShopUrlType('https://shop.tiktok.com/br/pdp/item')).toBe('product_without_id')
  })

  it('normaliza metadata pública e preserva a fonte', async () => {
    const fetchMock = vi.fn(async () => new Response('<html><head><meta property="og:title" content="Camisa Social"><meta property="og:image" content="https://cdn.test/camisa.jpg"><meta property="og:description" content="Camisa feminina"><meta property="product:price:amount" content="79.9"><meta property="product:price:currency" content="BRL"></head></html>', { status: 200 }))
    const result = await extractTikTokProduct(productUrl, fetchMock)

    expect(result.ok).toBe(true)
    expect(result.product.name).toBe('Camisa Social')
    expect(result.product.image).toBe('https://cdn.test/camisa.jpg')
    expect(result.product.price).toBe(79.9)
    expect(result.product.source).toBe('tiktok-shop')
    expect(result.product.sourceProductId).toBe('1733465337413732298')
    expect(result.requiresManual).toBe(false)
  })

  it('mantém preço ausente como null, nunca zero', async () => {
    const result = await extractTikTokProduct(productUrl, async () => new Response('<html></html>', { status: 200 }))

    expect(result.product.price).toBeNull()
  })

  it('prioriza JSON-LD e limpa o título derivado do slug', async () => {
    const html = '<script type="application/ld+json">{"@type":"Product","name":"Camisa Feminina Manga Longa com Botões","image":["https://cdn.test/structured.jpg"],"description":"Camisa social","offers":{"price":"89.90","priceCurrency":"BRL"}}</script>'
    const result = await extractTikTokProduct(productUrl, async () => new Response(html, { status: 200 }))

    expect(result.product.name).toBe('Camisa Feminina Manga Longa com Botões')
    expect(result.product.price).toBe(89.9)
    expect(result.product.images).toContain('https://cdn.test/structured.jpg')
  })

  it('retorna produto parcial quando a página é bloqueada', async () => {
    const fetchMock = vi.fn(async () => new Response('blocked', { status: 403 }))
    const result = await extractTikTokProduct(productUrl, fetchMock)

    expect(result.ok).toBe(true)
    expect(result.requiresManual).toBe(true)
    expect(result.product.sourceMetadata.providerStatus).toBe('blocked')
    expect(result.warnings.join(' ')).toContain('limitou')
  })

  it('responde POST válido com produto normalizado', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<meta property="og:title" content="Produto público">', { status: 200 })))
    const response = await importProductPost(new Request('http://localhost/api/product/import', { method: 'POST', headers: authHeaders, body: JSON.stringify({ url: productUrl }) }))
    const payload = await response.json()

    expect(response.status).toBe(200)
    expect(payload.product.source).toBe('tiktok-shop')
  })

  it('rejeita POST sem URL e URL inválida', async () => {
    const missingResponse = await importProductPost(new Request('http://localhost/api/product/import', { method: 'POST', headers: authHeaders, body: '{}' }))
    const invalidResponse = await importProductPost(new Request('http://localhost/api/product/import', { method: 'POST', headers: authHeaders, body: JSON.stringify({ url: 'https://example.com/product/1' }) }))

    expect(missingResponse.status).toBe(400)
    expect(invalidResponse.status).toBe(400)
  })

  it('retorna feedback específico para campo vazio e fonte incompatível', async () => {
    const empty = await importProductFromUrl('')
    const otherSource = await importProductFromUrl('https://example.com/product/1')

    expect(empty.error.message).toContain('Cole o link')
    expect(otherSource.error.message).toContain('TikTok Shop')
  })
})
