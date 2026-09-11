import { useCallback, useEffect, useRef, useState } from 'react'
import { LockKeyhole, ShieldCheck } from 'lucide-react'
import { clearAppAccessToken, getAppAccessToken, setAppAccessToken } from '../services/apiAuth'

export default function AppAccessGate({ children }) {
  const initialTokenRef = useRef(getAppAccessToken())
  const [token, setToken] = useState(initialTokenRef.current)
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(Boolean(initialTokenRef.current))
  const [error, setError] = useState('')

  const verify = useCallback(async candidate => {
    setChecking(true)
    setError('')
    try {
      const response = await fetch('/api/auth/check', { headers: { Authorization: `Bearer ${candidate}` } })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message || 'Token inválido.')
      setAppAccessToken(candidate)
      setAuthorized(true)
    } catch (err) {
      const isStoredToken = candidate === initialTokenRef.current
      clearAppAccessToken()
      setAuthorized(false)
      setToken(isStoredToken ? '' : candidate)
      setError(isStoredToken ? '' : (err.message || 'Não foi possível validar o acesso.'))
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    if (!initialTokenRef.current) return undefined
    const timer = window.setTimeout(() => verify(initialTokenRef.current), 0)
    return () => window.clearTimeout(timer)
  }, [verify])

  if (authorized) return children

  return (
    <main className="access-gate">
      <section className="access-card">
        <div className="access-icon"><LockKeyhole size={28} /></div>
        <span className="eyebrow">ACHADOS EM 1 MIN</span>
        <h1>Painel protegido</h1>
        <p>Informe o token de acesso configurado no servidor para continuar. O token fica apenas nesta sessão do navegador.</p>
        <label>Token de acesso<input type="password" value={token} onChange={event => setToken(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && token.trim()) verify(token.trim()) }} placeholder="Cole o token do painel" autoComplete="off" /></label>
        {error && <div className="access-error">{error}</div>}
        <button className="primary access-submit" type="button" onClick={() => verify(token.trim())} disabled={!token.trim() || checking}>
          <ShieldCheck size={17} /> {checking ? 'Validando...' : 'Entrar no painel'}
        </button>
        <small>As chaves de IA continuam armazenadas no servidor e não são exibidas aqui.</small>
      </section>
    </main>
  )
}
