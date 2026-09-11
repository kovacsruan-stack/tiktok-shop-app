from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

def write(path, text):
    (ROOT / path).write_text(text)
    print(f'normalized {path}')

# mediaHandlers.js accumulated repeated image limits and reference helpers.
p = ROOT / 'server/mediaHandlers.js'
text = p.read_text()
text = re.sub(r"(?:const maxImageConcepts = 3\nconst maxImagePromptLength = 9000\n)+", "const maxImageConcepts = 3\nconst maxImagePromptLength = 9000\n", text)
reference_entry = "  const references = await loadGenerationReferences(concept)\n  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)\n"
text = re.sub(r"(?:  const references = await loadGenerationReferences\(concept\)\n  if \(references\.length\) return generateOpenAiImageWithReferences\(concept, env, references\)\n)+", reference_entry, text)
reference_block_pattern = r"function parseReferenceDataUrl\(value = ''\) \{[\s\S]*?\n\}\n\nasync function loadReferenceImage\(source\) \{[\s\S]*?\n\}\n\nasync function loadGenerationReferences\(concept\) \{[\s\S]*?\n\}\n\nasync function generateOpenAiImageWithReferences\(concept, env, references\) \{[\s\S]*?\n\}\n"
matches = list(re.finditer(reference_block_pattern, text))
if len(matches) > 1:
    first_end = matches[0].end()
    duplicate_spans = [(match.start(), match.end()) for match in matches[1:]]
    for start, end in reversed(duplicate_spans):
        text = text[:start] + text[end:]
write('server/mediaHandlers.js', text)

# imageServer.js accumulated repeated idempotency patches. Keep one declaration,
# one route flag and one handler block.
p = ROOT / 'server/imageServer.js'
text = p.read_text()
text = re.sub(r"(?:import \{ generateCreativePlan \} from './creativePlan\.js'\n)+", "import { generateCreativePlan } from './creativePlan.js'\n", text)
text = re.sub(r"(?:  const isCreativePlan = request\.method === 'POST' && url\.pathname === '/api/creative/plan'\n)+", "  const isCreativePlan = request.method === 'POST' && url.pathname === '/api/creative/plan'\n", text)
creative_block = """    if (isCreativePlan) {
      const body = await readJsonBody(request)
      const result = await generateCreativePlan({ product: body?.product, model: body?.model, objective: body?.objective || 'Vender', localPlan: body?.localPlan || {}, apiKey: runtimeEnv.OPENAI_API_KEY, textModel: runtimeEnv.OPENAI_TEXT_MODEL })
      return sendJson(response, 200, { ok: true, plan: result })
    }
"""
while text.count(creative_block) > 1:
    text = text.replace(creative_block, '', 1)
write('server/imageServer.js', text)

# security.js accumulated repeated constants/helpers. Keep one copy.
p = ROOT / 'server/security.js'
text = p.read_text()
text = re.sub(r"(?:const MAX_BUCKETS = 5000\n)+", "const MAX_BUCKETS = 5000\n", text)
ref_block = """export const MAX_IMAGE_CONCEPTS = 3
export const MAX_IMAGE_PROMPT_LENGTH = 9000

export function isAllowedReferenceMime(value = '') {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())
}

"""
while text.count(ref_block) > 1:
    text = text.replace(ref_block, '', 1)
write('server/security.js', text)

# AppV04 accumulated repeated AI-plan state declarations and dashboard brand lines.
p = ROOT / 'src/AppV04.jsx'
text = p.read_text()
for line in [
    "  const [aiPlan, setAiPlan] = useState(null)\n",
    "  const [aiPlanStatus, setAiPlanStatus] = useState('idle')\n",
    "  const [aiPlanError, setAiPlanError] = useState('')\n",
]:
    while text.count(line) > 1:
        text = text.replace(line, '', 1)
brand_line = "    <div className=\"home-brand-line\"><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div>\n"
while text.count(brand_line) > 1:
    text = text.replace(brand_line, '', 1)
write('src/AppV04.jsx', text)

# VisualConceptsPanel accumulated a second copy of the object-URL helpers.
p = ROOT / 'src/components/VisualConceptsPanel.jsx'
text = p.read_text()
marker = "  const objectUrlsRef = useRef(new Set())"
first = text.find(marker)
second = text.find(marker, first + len(marker)) if first >= 0 else -1
if second >= 0:
    concepts_marker = "\n  const concepts = useMemo("
    concepts_index = text.find(concepts_marker, second)
    if concepts_index >= 0:
        text = text[:second] + text[concepts_index:]
write('src/components/VisualConceptsPanel.jsx', text)

# main.jsx accumulated repeated error-boundary declarations. Keep exactly one class.
p = ROOT / 'src/main.jsx'
text = p.read_text()
boundary = """class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error('Achados em 1 Min render error:', error) }
  render() {
    if (!this.state.error) return this.props.children
    return <main className=\"app-error-boundary\"><div><span className=\"eyebrow\">RECUPERAÇÃO</span><h1>Essa etapa encontrou um erro</h1><p>Seu projeto continua salvo. Recarregue esta etapa para continuar.</p><button className=\"primary\" type=\"button\" onClick={() => window.location.reload()}>Recarregar</button></div></main>
  }
}
"""
text = re.sub(r"class AppErrorBoundary extends React\.Component \{[\s\S]*?\n\}\n\nimport ReactDOM", boundary + "\nimport ReactDOM", text, count=1)
write('src/main.jsx', text)

# AppAccessGate: React 19's hooks lint no longer allows reading ref.current during render.
write('src/components/AppAccessGate.jsx', """import { useCallback, useEffect, useState } from 'react'
import { LockKeyhole, ShieldCheck } from 'lucide-react'
import { clearAppAccessToken, getAppAccessToken, setAppAccessToken } from '../services/apiAuth'

export default function AppAccessGate({ children }) {
  const [initialToken] = useState(() => getAppAccessToken())
  const [token, setToken] = useState(initialToken)
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(Boolean(initialToken))
  const [error, setError] = useState('')

  const verify = useCallback(async (candidate, showError = false) => {
    setChecking(true)
    setError('')
    try {
      const response = await fetch('/api/auth/check', { headers: { Authorization: `Bearer ${candidate}` } })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message || 'Token inválido.')
      setAppAccessToken(candidate)
      setAuthorized(true)
    } catch (err) {
      clearAppAccessToken()
      setAuthorized(false)
      setToken(showError ? candidate : '')
      if (showError) setError(err.message || 'Não foi possível validar o acesso.')
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    if (!initialToken) return undefined
    const timer = window.setTimeout(() => verify(initialToken, false), 0)
    return () => window.clearTimeout(timer)
  }, [initialToken, verify])

  if (authorized) return children

  return (
    <main className="access-gate">
      <section className="access-card">
        <div className="access-icon"><LockKeyhole size={28} /></div>
        <span className="eyebrow">ACHADOS EM 1 MIN</span>
        <h1>Painel protegido</h1>
        <p>Informe o token de acesso configurado no servidor para continuar. O token fica apenas nesta sessão do navegador.</p>
        <label>Token de acesso<input type="password" value={token} onChange={event => { setToken(event.target.value); setError('') }} onKeyDown={event => { if (event.key === 'Enter' && token.trim()) verify(token.trim(), true) }} placeholder="Cole o token do painel" autoComplete="off" /></label>
        {error && <div className="access-error">{error}</div>}
        <button className="primary access-submit" type="button" onClick={() => verify(token.trim(), true)} disabled={!token.trim() || checking}>
          <ShieldCheck size={17} /> {checking ? 'Validando...' : 'Entrar no painel'}
        </button>
        <small>As chaves de IA continuam armazenadas no servidor e não são exibidas aqui.</small>
      </section>
    </main>
  )
}
""")

write('src/services/apiAuth.js', """const STORAGE_KEY = 'achados-em-1-min:access-token'

export function getAppAccessToken() {
  if (typeof window === 'undefined') return ''
  try { return window.sessionStorage.getItem(STORAGE_KEY) || '' } catch { return '' }
}

export function setAppAccessToken(token) {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.setItem(STORAGE_KEY, String(token || '').trim()) } catch { return }
}

export function clearAppAccessToken() {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.removeItem(STORAGE_KEY) } catch { return }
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
""")

print('cleanup complete')
