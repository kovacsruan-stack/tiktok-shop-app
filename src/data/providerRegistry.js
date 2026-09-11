export const providerStatuses = {
  notConfigured: 'not-configured',
  configuring: 'configuring',
  testing: 'testing',
  connected: 'connected',
  error: 'error',
}

export const providerRegistry = {
  openai: {
    id: 'openai',
    name: 'OpenAI',
    description: 'Geração de imagens e recursos de IA para criativos visuais.',
    category: 'Imagem',
    capabilities: ['image'],
    docsUrl: 'https://platform.openai.com/api-keys',
    docsCreateLabel: 'Gerar API OpenAI',
    docsManageLabel: 'Gerenciar API',
    status: providerStatuses.notConfigured,
    keyPreview: '',
    errorMessage: '',
  },
  google: {
    id: 'google',
    name: 'Google',
    description: 'Vídeo e recursos multimodais usados no fluxo de criação.',
    category: 'Vídeo + Áudio',
    capabilities: ['video', 'audio'],
    docsUrl: 'https://aistudio.google.com/apikey',
    docsCreateLabel: 'Gerar API Google',
    docsManageLabel: 'Gerenciar API',
    status: providerStatuses.notConfigured,
    keyPreview: '',
    errorMessage: '',
  },
}

export const providerOrder = ['openai', 'google']

export function createProviderRegistryState() {
  return Object.fromEntries(
    Object.entries(providerRegistry).map(([id, provider]) => [
      id,
      { ...provider },
    ]),
  )
}

export function createWorkspaceIntegrationState(workspaceId) {
  return Object.fromEntries(
    Object.entries(providerRegistry).map(([id, provider]) => [
      id,
      {
        ...provider,
        workspaceId,
      },
    ]),
  )
}

export function maskProviderKey(value) {
  const trimmed = String(value || '').trim()
  const suffix = trimmed.slice(-4)

  if (!suffix) {
    return ''
  }

  return `••••••••••••${suffix}`
}
