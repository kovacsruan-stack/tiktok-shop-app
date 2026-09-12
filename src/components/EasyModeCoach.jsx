import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react'

const BRIEF_KEY = 'achados-em-1-min:easy-brief'
const PHASE_KEY = 'achados-em-1-min:easy-phase'

const phases = {
  strategy: { eyebrow: 'PASSO 1 DE 4', title: 'A IA preparou sua estratégia', text: 'Você não precisa entender de marketing. Só confira a ideia e aprove.', action: 'Aprovar estratégia', target: 'Aprovar estratégia' },
  images: { eyebrow: 'PASSO 2 DE 4', title: 'Agora vamos criar as imagens', text: 'A IA já preparou os conceitos. Gere as imagens e escolha a melhor.', action: 'Gerar imagens', target: 'Gerar imagens' },
  storyboard: { eyebrow: 'PASSO 3 DE 4', title: 'Seu storyboard está pronto', text: 'Confira rapidamente a sequência e aprove para liberar o vídeo.', action: 'Aprovar storyboard', target: 'Aprovar storyboard' },
  video: { eyebrow: 'PASSO 4 DE 4', title: 'Vamos gerar seu vídeo', text: 'A última etapa de mídia está pronta. Depois é só revisar e salvar.', action: 'Gerar vídeo', target: 'Gerar vídeo' },
  done: { eyebrow: 'CONCLUÍDO', title: 'Conteúdo pronto 🎉', text: 'Seu conteúdo foi salvo. Você pode encontrá-lo em “Meus conteúdos”.', action: 'Ver conteúdo', target: 'Meus conteúdos' },
}

function read(key) {
  try { return JSON.parse(window.localStorage.getItem(key) || 'null') } catch { return null }
}

function detectPhase() {
  const text = document.body?.innerText || ''
  if (/salvar conteúdo|conteúdo salvo|conteúdo está pronto/i.test(text)) return 'done'
  if (/gerar vídeo/i.test(text)) return 'video'
  if (/aprovar storyboard/i.test(text)) return 'storyboard'
  if (/gerar imagens/i.test(text)) return 'images'
  if (/aprovar estratégia/i.test(text)) return 'strategy'
  return ''
}

function clickTarget(target) {
  const normalized = target.toLowerCase()
  const button = [...document.querySelectorAll('button')].find(item => item.textContent?.trim().toLowerCase().includes(normalized))
  button?.click()
  return Boolean(button)
}

export default function EasyModeCoach() {
  const [brief, setBrief] = useState(() => read(BRIEF_KEY))
  const [phase, setPhase] = useState(() => window.localStorage.getItem(PHASE_KEY) || '')
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const sync = () => {
      setBrief(read(BRIEF_KEY))
      const stored = window.localStorage.getItem(PHASE_KEY) || ''
      setPhase(stored || detectPhase())
      setDismissed(false)
    }
    const timer = window.setInterval(() => {
      if (!read(BRIEF_KEY)) return
      const detected = detectPhase()
      if (detected && detected !== phase) {
        window.localStorage.setItem(PHASE_KEY, detected)
        setPhase(detected)
      }
    }, 900)
    window.addEventListener('easy-start-complete', sync)
    window.addEventListener('easy-phase-change', sync)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('easy-start-complete', sync)
      window.removeEventListener('easy-phase-change', sync)
    }
  }, [phase])

  const current = useMemo(() => phases[phase], [phase])
  if (!brief || !current || dismissed) return null

  const dispatch = () => clickTarget(current.target)

  return <aside className="easy-coach" aria-live="polite">
    <button className="easy-coach-close" type="button" onClick={() => setDismissed(true)} aria-label="Fechar orientação"><X size={16} /></button>
    <div className="easy-coach-icon"><Sparkles size={18} /></div>
    <div className="easy-coach-content">
      <span>{current.eyebrow}</span>
      <strong>{current.title}</strong>
      <p>{current.text}</p>
      <button type="button" onClick={dispatch}>{current.action} <ArrowRight size={15} /></button>
    </div>
    {phase === 'done' && <CheckCircle2 className="easy-coach-done" size={20} />}
  </aside>
}
