import { useEffect, useRef, useState } from 'react'
import { createWorkspaceIntegrationState, maskProviderKey, providerRegistry, providerStatuses } from '../data/providerRegistry'
import { getPrimaryWorkspace } from '../data/workspaceData'

export function useWorkspaceState() {
  const [workspace] = useState(() => getPrimaryWorkspace())
  const [providers, setProviders] = useState(() => createWorkspaceIntegrationState(workspace.id))
  const providerTimersRef = useRef([])

  useEffect(() => () => {
    providerTimersRef.current.forEach(timerId => window.clearTimeout(timerId))
  }, [])

  const saveProvider = (providerId, rawKey) => {
    const maskedKey = maskProviderKey(rawKey)
    const shouldFail = rawKey.toLowerCase().includes('erro') || rawKey.toLowerCase().includes('error')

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

    const testingTimer = window.setTimeout(() => {
      setProviders(current => ({
        ...current,
        [providerId]: {
          ...current[providerId],
          status: providerStatuses.testing,
        },
      }))
    }, 550)

    const completionTimer = window.setTimeout(() => {
      setProviders(current => ({
        ...current,
        [providerId]: {
          ...current[providerId],
          status: shouldFail ? providerStatuses.error : providerStatuses.connected,
          keyPreview: maskedKey,
          errorMessage: shouldFail
            ? 'Falha simulada de interface. Ajuste a chave mock e tente novamente.'
            : '',
        },
      }))
    }, 1250)

    providerTimersRef.current = [testingTimer, completionTimer]
  }

  const removeProvider = providerId => {
    providerTimersRef.current.forEach(timerId => window.clearTimeout(timerId))
    providerTimersRef.current = []

    setProviders(current => ({
      ...current,
      [providerId]: {
        ...providerRegistry[providerId],
        workspaceId: workspace.id,
      },
    }))
  }

  return {
    workspace,
    providers,
    saveProvider,
    removeProvider,
  }
}
