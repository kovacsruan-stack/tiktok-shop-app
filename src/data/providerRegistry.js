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
    description: 'Estrutura preparada para vídeo e modelos multimodais do Google.',
    category: 'Vídeo',
    capabilities: ['video'],
    docsUrl: 'https://aistudio.google.com/apikey',
    docsCreateLabel: 'Gerar API Google',
    docsManageLabel: 'Gerenciar API',
    defaultModelLabel: 'Gemini Omni 1.1 Flash',
    technicalModelId: 'gemini-omni-1.1-flash',
    runtimeModeLabel: 'Modo de teste',
    audioModeLabel: 'Áudio nativo',
    status: providerStatuses.notConfigured,
    keyPreview: '',
    errorMessage: '',
  },
  audio: {
    id: 'audio',
    name: 'Áudio',
    description: 'Espaço reservado para voz, narração e áudio no futuro.',
    category: 'Áudio',
    capabilities: ['audio'],
    status: providerStatuses.notConfigured,
    keyPreview: '',
    errorMessage: '',
  },
}

export const providerOrder = ['openai', 'google', 'audio']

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
