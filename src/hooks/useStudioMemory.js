import { useCallback, useEffect, useMemo, useState } from 'react'

const storageKey = 'achados-em-1-min-v07'

function readStorage() {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const raw = window.localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeStorage(payload) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(storageKey, JSON.stringify(payload))
}

export function useStudioMemory() {
  const initial = useMemo(() => readStorage() || {}, [])
  const [savedContents, setSavedContents] = useState(initial.savedContents || [])
  const [favoriteProductIds, setFavoriteProductIds] = useState(initial.favoriteProductIds || [])
  const [draftSnapshot, setDraftSnapshot] = useState(initial.draftSnapshot || null)

  useEffect(() => {
    writeStorage({
      savedContents,
      favoriteProductIds,
      draftSnapshot,
    })
  }, [draftSnapshot, favoriteProductIds, savedContents])

  const saveDraftSnapshot = useCallback(snapshot => {
    setDraftSnapshot(current => (
      JSON.stringify(current) === JSON.stringify(snapshot)
        ? current
        : snapshot
    ))
  }, [])

  const saveContent = content => {
    setSavedContents(current => {
      const withoutCurrent = current.filter(item => item.id !== content.id)
      return [content, ...withoutCurrent]
    })
  }

  const updateContent = (contentId, updater) => {
    setSavedContents(current => current.map(item => (
      item.id === contentId
        ? typeof updater === 'function'
          ? updater(item)
          : { ...item, ...updater, updatedAt: new Date().toISOString() }
        : item
    )))
  }

  const toggleFavoriteProduct = productId => {
    setFavoriteProductIds(current => (
      current.includes(productId)
        ? current.filter(item => item !== productId)
        : [...current, productId]
    ))
  }

  return {
    savedContents,
    favoriteProductIds,
    draftSnapshot,
    saveDraftSnapshot,
    saveContent,
    updateContent,
    toggleFavoriteProduct,
  }
}
