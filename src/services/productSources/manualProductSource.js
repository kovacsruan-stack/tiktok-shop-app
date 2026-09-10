import { normalizeProduct, productSources } from '../../data/productDomain.js'

export const manualProductSource = {
  id: productSources.manual,
  label: 'Entrada manual',
  canHandle() {
    return true
  },
  async importProduct() {
    return {
      ok: false,
      error: {
        code: 'MANUAL_SOURCE_REQUIRES_INPUT',
        message: 'Preencha os dados do produto para continuar.',
        provider: productSources.manual,
        retryable: false,
      },
    }
  },
}

export function createManualProduct(input = {}) {
  const name = String(input.name || '').trim()
  if (!name) {
    return { ok: false, error: { code: 'PRODUCT_NAME_REQUIRED', message: 'Informe o nome do produto.', provider: 'manual', retryable: false } }
  }

  return {
    ok: true,
    product: normalizeProduct({
      ...input,
      id: input.id || `manual-${Date.now()}`,
      name,
      source: input.source || productSources.manual,
      sourceMetadata: {
        ...(input.sourceMetadata || {}),
        providerStatus: input.sourceMetadata?.providerStatus || 'manual',
        enteredBy: 'user',
      },
      status: 'Em análise',
      reason: input.description || 'Produto adicionado manualmente para análise.',
      benefits: input.features ? String(input.features).split(',').map(item => item.trim()).filter(Boolean) : [],
    }),
  }
}

export function createUrlProductFallback(url) {
  const normalizedUrl = String(url || '').trim()
  if (!normalizedUrl) {
    return { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'url', retryable: false } }
  }

  if (!/^https?:\/\/\S+$/i.test(normalizedUrl)) {
    return { ok: false, error: { code: 'INVALID_PRODUCT_URL', message: 'Cole uma URL válida começando com http:// ou https://.', provider: 'url', retryable: false } }
  }

  return {
    ok: false,
    error: {
      code: 'INVALID_PRODUCT_SOURCE',
      message: 'Esse link não parece ser da TikTok Shop.',
      provider: 'url',
      retryable: false,
    },
  }
}
