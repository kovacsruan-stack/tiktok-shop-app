import { describe, expect, it, vi } from 'vitest'
import { discoverProducts } from '../server/discoveryEngine.js'

describe('Public product discovery', () => {
  it('prioriza produto com imagem encontrada na página', async () => {
    const fetchMock = vi.fn(async url => {
      if (String(url).includes('bing.com/search')) {
        return new Response('<a href="https://shopee.com.br/produto-teste"><h2>Mini aspirador portátil</h2></a>', { status: 200 })
      }
      if (String(url).includes('shopee.com.br/produto-teste')) {
        return new Response('<meta property="og:title" content="Mini aspirador portátil"><meta property="og:image" content="https://cdn.example.com/produto.jpg"><meta property="product:price:amount" content="39,90"><meta property="product:price:currency" content="BRL">', { status: 200 })
      }
      return new Response('', { status: 200 })
    })

    const result = await discoverProducts({ query: 'mini aspirador', sources: ['shopee'], limit: 5 }, fetchMock)
    expect(result.ok).toBe(true)
    expect(result.products).toHaveLength(1)
    expect(result.products[0].image).toBe('https://cdn.example.com/produto.jpg')
    expect(result.products[0].sourceMetadata.imageConfidence).toBe(90)
  })

  it('usa pesquisa pública de imagens como fallback quando a página não entrega imagem', async () => {
    const fetchMock = vi.fn(async url => {
      if (String(url).includes('bing.com/search')) return new Response('<a href="https://shopee.com.br/produto-teste"><h2>Produto sem imagem</h2></a>', { status: 200 })
      if (String(url).includes('bing.com/images')) return new Response('{"murl":"https://cdn.example.com/fallback.jpg"}', { status: 200 })
      if (String(url).includes('shopee.com.br/produto-teste')) return new Response('<meta property="og:title" content="Produto sem imagem">', { status: 200 })
      return new Response('', { status: 200 })
    })

    const result = await discoverProducts({ query: 'produto teste', sources: ['shopee'], limit: 5 }, fetchMock)
    expect(result.products).toHaveLength(1)
    expect(result.products[0].image).toBe('https://cdn.example.com/fallback.jpg')
    expect(result.products[0].sourceMetadata.imageConfidence).toBe(65)
  })
})
