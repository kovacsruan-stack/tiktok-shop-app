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

function sanitizeDraftSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot

  const generatedImages = Array.isArray(snapshot.generatedImages)
    ? snapshot.generatedImages.map(image => ({
        ...image,
        imageData: '',
        b64Json: null,
        url: String(image?.url || '').startsWith('data:') || String(image?.url || '').startsWith('blob:') ? '' : (image?.url || ''),
        imageUrl: String(image?.imageUrl || '').startsWith('data:') || String(image?.imageUrl || '').startsWith('blob:') ? '' : (image?.imageUrl || ''),
      }))
    : []

  return { ...snapshot, generatedImages }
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
    const safeSnapshot = sanitizeDraftSnapshot(snapshot)
    setDraftSnapshot(current => (
      JSON.stringify(current) === JSON.stringify(safeSnapshot)
        ? current
        : safeSnapshot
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
