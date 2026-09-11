export const discoverySourceOptions = [
  { id: 'tiktok', label: 'TikTok Shop', description: 'Pesquisa pública de páginas de produtos' },
  { id: 'shopee', label: 'Shopee', description: 'Pesquisa pública de páginas de produtos' },
  { id: 'mercadoLivre', label: 'Mercado Livre', description: 'Pesquisa pública de páginas de produtos' },
  { id: 'web', label: 'Web', description: 'Outras páginas públicas de ecommerce' },
]

export async function discoverProducts(options = {}) {
  const response = await fetch('/api/discovery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: String(options.query || '').trim(),
      sources: options.sources?.length ? options.sources : ['tiktok', 'shopee'],
      category: options.category || 'Todos',
      limit: Math.max(1, Math.min(20, Number(options.limit) || 8)),
    }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error?.message || 'Não foi possível pesquisar produtos.')
  }

  return { ok: true, ...payload }
}
