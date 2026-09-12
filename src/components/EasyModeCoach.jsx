import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react'

const BRIEF_KEY = 'achados-em-1-min:easy-brief'
const PHASE_KEY = 'achados-em-1-min:easy-phase'

const phases = {
  strategy: {
    eyebrow: 'PASSO 1 DE 4',
    title: 'A IA preparou sua estratégia',
    text: 'Você não precisa entender de marketing. Só confira a ideia e aprove.',
    action: 'Aprovar estratégia',
    event: 'approve-strategy',
  },
  images: {
    eyebrow: 'PASSO 2 DE 4',
    title: 'Agora vamos criar as imagens',
    text: 'Clique em “Gerar imagens”. Depois escolha a imagem que mais gostar.',
    action: 'abrir imagens',
    event: 'open-creatives',
  },
  storyboard: {
    eyebrow: 'PASSO 3 DE 4',
    title: 'Seu vídeo está sendo preparado',
    text: 'Confira o storyboard e aprove para liberar a geração do vídeo.',
    action: 'Abrir storyboard',
    event: 'open-storyboard',
  },
  video: {
    eyebrow: 'PASSO 4 DE 4',
    title: 'Seu conteúdo está quase pronto',
    text: 'Gere o vídeo, revise e salve o conteúdo quando estiver satisfeito.',
    action: 'Abrir vídeo',
    event: 'open-video',
  },
  done: {
    eyebrow: 'CONCLUÍDO',
    title: 'Conteúdo pronto 🎉',
    text: 'Seu conteúdo foi salvo. Você pode encontrá-lo em “Meus conteúdos”.',
    action: 'Ver conteúdo',
    event: 'open-contents',
  },
}

function read(key) {
  try { return JSON.parse(window.localStorage.getItem(key) || 'null') } catch { return null }
}

export default function EasyModeCoach() {
  const [brief, setBrief] = useState(() => read(BRIEF_KEY))
  const [phase, setPhase] = useState(() => window.localStorage.getItem(PHASE_KEY) || '')
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const sync = () => {
      setBrief(read(BRIEF_KEY))
      setPhase(window.localStorage.getItem(PHASE_KEY) || '')
      setDismissed(false)
    }
    window.addEventListener('easy-start-complete', sync)
    window.addEventListener('easy-phase-change', sync)
    return () => {
      window.removeEventListener('easy-start-complete', sync)
      window.removeEventListener('easy-phase-change', sync)
    }
  }, [])

  const current = useMemo(() => phases[phase], [phase])
  if (!brief || !current || dismissed) return null

  const dispatch = () => window.dispatchEvent(new CustomEvent('easy-mode-action', { detail: current.event }))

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
