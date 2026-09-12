const clean = value => String(value || '').trim()

export const promptBuilderOptions = {
  environments: ['academia', 'estúdio', 'casa', 'exterior', 'escritório', 'cozinha'],
  subjects: ['produto', 'pessoa', 'produto em uso', 'detalhe do produto'],
  lighting: ['natural', 'comercial suave', 'dramática', 'alta definição'],
  framing: ['close', 'meio corpo', 'corpo inteiro', 'produto central'],
  styles: ['comercial', 'lifestyle', 'editorial', 'UGC', 'cinematográfico'],
}

export function buildStructuredPrompt({ product, environment, subject, lighting, framing, style, action, extra }) {
  const parts = [
    clean(product) && `Produto: ${clean(product)}.`,
    clean(environment) && `Ambiente: ${clean(environment)}.`,
    clean(subject) && `Sujeito: ${clean(subject)}.`,
    clean(action) && `Ação: ${clean(action)}.`,
    clean(lighting) && `Iluminação: ${clean(lighting)}.`,
    clean(framing) && `Enquadramento: ${clean(framing)}.`,
    clean(style) && `Direção visual: ${clean(style)}.`,
    clean(extra) && `Observações: ${clean(extra)}.`,
  ].filter(Boolean)

  return parts.join(' ')
}

export function createPromptPreset(values = {}) {
  return {
    id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...Object.fromEntries(Object.keys(promptBuilderOptions).map(key => [key, clean(values[key])])),
    product: clean(values.product),
    action: clean(values.action),
    extra: clean(values.extra),
    prompt: buildStructuredPrompt(values),
    createdAt: new Date().toISOString(),
  }
}
