const STORAGE_KEY = 'achados-em-1-min:access-token'

export function getAppAccessToken() {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setAppAccessToken(token) {
  if (typeof window === 'undefined') return
  const value = String(token || '').trim()
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, value)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    return
  }
}

export function clearAppAccessToken() {
  if (typeof window === 'undefined') return
  try { window.localStorage.removeItem(STORAGE_KEY) } catch { return }
}

export function installApiAuthInterceptor() {
  if (typeof window === 'undefined' || window.__achadosApiAuthInstalled) return
  const originalFetch = window.fetch.bind(window)
  window.fetch = (input, init = {}) => {
    const rawUrl = typeof input === 'string' ? input : input?.url || ''
    let parsed
    try { parsed = new URL(rawUrl, window.location.href) } catch { return originalFetch(input, init) }
    const isApi = parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/')
    if (!isApi) return originalFetch(input, init)
    const token = getAppAccessToken()
    if (!token) return originalFetch(input, init)
    const headers = new Headers(init.headers || (typeof input !== 'string' ? input?.headers : undefined))
    headers.set('Authorization', `Bearer ${token}`)
    return originalFetch(input, { ...init, headers })
  }
  window.__achadosApiAuthInstalled = true
}
