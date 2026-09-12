import { useEffect, useRef, useState } from 'react'
import { createWorkspaceIntegrationState, maskProviderKey, providerRegistry, providerStatuses } from '../data/providerRegistry'
import { getPrimaryWorkspace } from '../data/workspaceData'

async function loadStoredProviders(workspaceId) {
  const base = createWorkspaceIntegrationState(workspaceId)

  try {
    const response = await fetch('/api/providers', { headers: { Accept: 'application/json' } })
    if (!response.ok) return base
    const payload = await response.json()
    const storedProviders = Array.isArray(payload.providers)
      ? Object.fromEntries(payload.providers.map(provider => [provider.id, provider]))
      : payload.providers || {}

    return Object.fromEntries(
      Object.entries(base).map(([id, provider]) => [
        id,
        storedProviders[id]?.configured
          ? {
              ...provider,
              status: providerStatuses.connected,
              keyPreview: storedProviders[id].source === 'environment' ? '••••••••••••ambiente' : '••••••••••••salvo',
            }
          : provider,
      ]),
    )
  } catch {
    return base
  }
}

export function useWorkspaceState() {
  const [workspace] = useState(() => getPrimaryWorkspace())
  const [providers, setProviders] = useState(() => createWorkspaceIntegrationState(workspace.id))
  const providerTimersRef = useRef([])

  useEffect(() => {
    let active = true
    loadStoredProviders(workspace.id).then(next => {
      if (active) setProviders(next)
    })

    return () => {
      active = false
      providerTimersRef.current.forEach(timerId => window.clearTimeout(timerId))
    }
  }, [workspace.id])

  const saveProvider = async (providerId, rawKey) => {
    const maskedKey = maskProviderKey(rawKey)

    providerTimersRef.current.forEach(timerId => window.clearTimeout(timerId))
    providerTimersRef.current = []

    setProviders(current => ({
      ...current,
      [providerId]: {
        ...current[providerId],
        status: providerStatuses.configuring,
        keyPreview: maskedKey,
        errorMessage: '',
      },
    }))

    try {
      const saveResponse = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId, apiKey: rawKey }),
      })

      if (!saveResponse.ok) {
        const payload = await saveResponse.json().catch(() => ({}))
        throw new Error(payload.error?.message || 'Não foi possível salvar a credencial no servidor.')
      }

      setProviders(current => ({
        ...current,
        [providerId]: { ...current[providerId], status: providerStatuses.testing },
      }))

      const testResponse = await fetch('/api/providers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId }),
      })
      const testPayload = await testResponse.json().catch(() => ({}))

      if (!testResponse.ok || !testPayload.ok) {
        throw new Error(testPayload.error?.message || 'A API Key foi rejeitada pelo provider.')
      }

      setProviders(current => ({
        ...current,
        [providerId]: {
          ...current[providerId],
          status: providerStatuses.connected,
          keyPreview: maskedKey,
          errorMessage: '',
        },
      }))
    } catch (error) {
      setProviders(current => ({
        ...current,
        [providerId]: {
          ...current[providerId],
          status: providerStatuses.error,
          keyPreview: maskedKey,
          errorMessage: error.message || 'Não foi possível configurar o provider.',
        },
      }))
    }
  }

  const removeProvider = async providerId => {
    providerTimersRef.current.forEach(timerId => window.clearTimeout(timerId))
    providerTimersRef.current = []

    try {
      await fetch(`/api/providers/${encodeURIComponent(providerId)}`, { method: 'DELETE' })
    } finally {
      setProviders(current => ({
        ...current,
        [providerId]: {
          ...providerRegistry[providerId],
          workspaceId: workspace.id,
        },
      }))
    }
  }

  return { workspace, providers, saveProvider, removeProvider }
}
