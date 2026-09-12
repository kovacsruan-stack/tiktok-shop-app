const order = ['openai', 'google']

export function rankProviders(statuses = [], preferred = '') {
  const configured = new Map(statuses.filter(item => item?.configured).map(item => [item.id, item]))
  const candidates = preferred ? [preferred, ...order.filter(id => id !== preferred)] : order
  return candidates.filter(id => configured.has(id))
}

export async function withProviderFallback({ providers = [], execute, onFallback } = {}) {
  if (!providers.length) throw new Error('Nenhum provider configurado.')
  let lastError
  for (let index = 0; index < providers.length; index += 1) {
    const provider = providers[index]
    try { return { provider, result: await execute(provider) } }
    catch (error) {
      lastError = error
      if (index < providers.length - 1) await onFallback?.(provider, providers[index + 1], error)
    }
  }
  throw lastError || new Error('Todos os providers falharam.')
}
