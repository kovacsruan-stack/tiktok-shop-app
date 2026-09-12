export async function executeWithProviderFallback({ providers = [], execute, shouldFallback = () => true } = {}) {
  let lastError
  for (let index = 0; index < providers.length; index += 1) {
    const provider = providers[index]
    try { return { provider, result: await execute(provider) } }
    catch (error) {
      lastError = error
      const nextProvider = providers[index + 1]
      if (!nextProvider || !shouldFallback(error, provider, nextProvider)) break
    }
  }
  throw lastError || new Error('Nenhum provider disponível.')
}

export function isRetryableProviderError(error) {
  const status = Number(error?.status || error?.statusCode)
  return status === 408 || status === 409 || status === 429 || status >= 500
}
