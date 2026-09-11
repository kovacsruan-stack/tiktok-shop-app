import { useEffect, useRef, useState } from 'react'
import { createWorkspaceIntegrationState, maskProviderKey, providerRegistry, providerStatuses } from '../data/providerRegistry'
import { getPrimaryWorkspace } from '../data/workspaceData'

const PROVIDER_PERSISTENCE_KEY = 'achados-em-1-min:provider-config'

function readLocalProviderKeys() {
  if (typeof window === 'undefined') return {}
  try {
    const value = JSON.parse(window.localStorage.getItem(PROVIDER_PERSISTENCE_KEY) || '{}')
    return value && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}

function writeLocalProviderKey(providerId, apiKey) {
  try {
    const current = readLocalProviderKeys()
    if (apiKey) current[providerId] = apiKey
    else delete current[providerId]
    window.localStorage.setItem(PROVIDER_PERSISTENCE_KEY, JSON.stringify(current))
  } catch {
    // The server remains the source of truth when browser storage is unavailable.
  }
}

async function rehydrateLocalProviders(localKeys) {
  await Promise.all(Object.entries(localKeys).map(async ([providerId, apiKey]) => {
    if (!apiKey) return
    try {
      await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId, apiKey }),
      })
    } catch {
      // A later provider call will surface the actual server error.
    }
  }))
}

async function loadStoredProviders(workspaceId) {
  const base = createWorkspaceIntegrationState(workspaceId)
  const localKeys = readLocalProviderKeys()
  const localState = Object.fromEntries(
    Object.entries(base).map(([id, provider]) => [
      id,
      localKeys[id]
        ? { ...provider, status: providerStatuses.connected, keyPreview: maskProviderKey(localKeys[id]) }
        : provider,
    ]),
  )

  try {
    const response = await fetch('/api/providers', { headers: { Accept: 'application/json' } })
    if (!response.ok) return localState
    const payload = await response.json()
    return Object.fromEntries(
      Object.entries(localState).map(([id, provider]) => [
        id,
        payload.providers?.[id]?.configured || localKeys[id]
          ? { ...provider, status: providerStatuses.connected, keyPreview: localKeys[id] ? maskProviderKey(localKeys[id]) : '••••••••••••salvo' }
          : provider,
      ]),
    )
  } catch {
    return localState
  }
}

export function useWorkspaceState() {
  const [workspace] = useState(() => getPrimaryWorkspace())
  const [providers, setProviders] = useState(() => createWorkspaceIntegrationState(workspace.id))
  const providerTimersRef = useRef([])

  useEffect(() => {
    let active = true
    const localKeys = readLocalProviderKeys()
    loadStoredProviders(workspace.id).then(next => {
      if (active) setProviders(next)
    })
    rehydrateLocalProviders(localKeys)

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

      writeLocalProviderKey(providerId, rawKey)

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

    writeLocalProviderKey(providerId, '')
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
