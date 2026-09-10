import { discoverProducts } from '../data/discovery'
import { products as mockProducts } from '../data/mockData'

const adapters = new Map()

export function registerProductSource(sourceId, adapter) {
  if (!sourceId || !adapter) throw new Error('Fonte de produto inválida.')
  adapters.set(sourceId, adapter)
}

export function listProductSources() {
  return [...adapters.entries()].map(([id, adapter]) => ({ id, ...adapter }))
}

export async function discoverFromSource(sourceId = 'mock', options = {}) {
  if (sourceId === 'mock') {
    return discoverProducts({ candidates: mockProducts, source: 'mock' })
  }

  const adapter = adapters.get(sourceId)
  if (!adapter?.discover) {
    throw new Error(`Fonte de descoberta não disponível: ${sourceId}`)
  }

  const candidates = await adapter.discover(options)
  return discoverProducts({ candidates, source: sourceId })
}

export async function discoverOpportunities({ sources = ['mock'], ...options } = {}) {
  const uniqueSources = [...new Set(sources)]
  const results = await Promise.all(
    uniqueSources.map(async source => {
      try {
        return await discoverFromSource(source, options)
      } catch (error) {
        return [{
          id: `source-error-${source}`,
          source,
          sourceUnavailable: true,
          sourceError: error.message,
        }]
      }
    }),
  )

  return results
    .flat()
    .filter(product => !product.sourceUnavailable)
    .sort((a, b) => b.opportunity - a.opportunity)
}
