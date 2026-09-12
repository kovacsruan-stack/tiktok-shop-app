import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bot, Check, ChevronLeft, Image, MessageCircle, Play, Sparkles, WandSparkles } from 'lucide-react'

const STORAGE_KEY = 'achados-em-1-min:easy-start-v1'

const steps = [
  { title: 'O que você quer divulgar?', subtitle: 'Pode ser o nome de um produto, serviço ou até uma ideia.', key: 'product' },
  { title: 'Onde você quer publicar?', subtitle: 'A gente adapta o formato automaticamente.', key: 'platform' },
  { title: 'Qual é o seu objetivo?', subtitle: 'Isso ajuda a IA a escolher a melhor estratégia.', key: 'objective' },
  { title: 'Quanto você quer controlar?', subtitle: 'Se quiser, a IA decide praticamente tudo.', key: 'mode' },
]

const platforms = [
  ['Instagram', '📱'],
  ['TikTok', '🎬'],
  ['Facebook', '👥'],
  ['WhatsApp', '💬'],
]

const objectives = [
  ['Vender', 'Quero transformar atenção em vendas.'],
  ['Explicar', 'Quero mostrar como o produto funciona.'],
  ['Viralizar', 'Quero uma ideia forte para chamar atenção.'],
  ['Testar', 'Quero experimentar uma abordagem diferente.'],
]

const modes = [
  { id: 'automatic', icon: Sparkles, title: 'A IA decide por mim', text: 'Recomendado. Você só aprova o resultado.' },
  { id: 'assisted', icon: WandSparkles, title: 'Quero participar', text: 'Você escolhe o essencial e a IA recomenda o resto.' },
  { id: 'manual', icon: MessageCircle, title: 'Quero personalizar', text: 'Mostra opções avançadas para quem já sabe o que quer.' },
]

function readBrief() {
  try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null') } catch { return null }
}

function nativeSetInputValue(input, value) {
  if (!input) return
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

function clickButtonWithText(text, root = document) {
  const normalized = String(text).trim().toLowerCase()
  const button = [...root.querySelectorAll('button')].find(item => item.textContent?.trim().toLowerCase().includes(normalized))
  button?.click()
  return Boolean(button)
}

function findProductCard(name) {
  const normalized = name.trim().toLowerCase()
  return [...document.querySelectorAll('.saved-product-card, .discovery-result-card')]
    .find(card => card.textContent?.toLowerCase().includes(normalized))
}

function openProducts() {
  const button = [...document.querySelectorAll('button.nav-item')].find(item => item.textContent?.includes('Produtos'))
  button?.click()
}

function startCreation(brief) {
  openProducts()

  window.setTimeout(() => {
    const searchButton = [...document.querySelectorAll('button')].find(item => item.textContent?.includes('Procurar com IA'))
    if (searchButton) searchButton.click()

    window.setTimeout(() => {
      const queryInput = [...document.querySelectorAll('input')].find(input => input.placeholder?.includes('tênis de corrida') || input.getAttribute('aria-label')?.toLowerCase().includes('produto'))
      if (!queryInput) return
      nativeSetInputValue(queryInput, brief.product)
      const search = [...document.querySelectorAll('button')].find(item => item.textContent?.includes('Pesquisar produtos'))
      search?.click()

      window.setTimeout(() => {
        let card = findProductCard(brief.product)
        if (card?.classList.contains('discovery-result-card')) {
          card.querySelector('button')?.click()
        }

        window.setTimeout(() => {
          card = findProductCard(brief.product)
          const useButton = card?.querySelector('.saved-product-actions .primary')
          if (useButton) {
            useButton.click()
            finishNavigation(brief)
            return
          }

          // Se a pesquisa não encontrou o produto, cria um cadastro mínimo automaticamente.
          clickButtonWithText('Cadastrar manualmente')
          window.setTimeout(() => {
            const nameInput = [...document.querySelectorAll('input')].find(input => input.placeholder?.includes('Mini aspirador') || input.previousElementSibling?.textContent?.includes('Nome do produto'))
            nativeSetInputValue(nameInput, brief.product)
            clickButtonWithText('Salvar produto')
            window.setTimeout(() => {
              const saved = findProductCard(brief.product)
              saved?.querySelector('.saved-product-actions .primary')?.click()
              finishNavigation(brief)
            }, 900)
          }, 250)
        }, 900)
      }, 2200)
    }, 250)
  }, 450)
}

function finishNavigation(brief) {
  window.setTimeout(() => {
    const objectiveButton = [...document.querySelectorAll('button')].find(item => item.textContent?.trim() === brief.objective)
    objectiveButton?.click()
    const automaticButton = [...document.querySelectorAll('button')].find(item => item.textContent?.includes('Criar com IA'))
    automaticButton?.click()
    window.localStorage.setItem('achados-em-1-min:easy-phase', 'strategy')
    window.dispatchEvent(new CustomEvent('easy-phase-change'))
  }, 650)
}

export default function EasyStart() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [brief, setBrief] = useState(() => readBrief() || { product: '', platform: '', objective: '', mode: 'automatic' })
  const [finished, setFinished] = useState(false)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    if (readBrief()) return
    const timer = window.setTimeout(() => setOpen(true), 700)
    return () => window.clearTimeout(timer)
  }, [])

  const current = steps[step]
  const canContinue = useMemo(() => {
    if (current.key === 'product') return brief.product.trim().length >= 2
    return Boolean(brief[current.key])
  }, [brief, current])

  function update(key, value) {
    setBrief(previous => ({ ...previous, [key]: value }))
  }

  function next() {
    if (!canContinue) return
    if (step < steps.length - 1) setStep(value => value + 1)
    else {
      const saved = { ...brief, createdAt: new Date().toISOString() }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
      window.localStorage.setItem('achados-em-1-min:easy-brief', JSON.stringify(saved))
      window.localStorage.setItem('achados-em-1-min:easy-phase', 'strategy')
      window.dispatchEvent(new CustomEvent('easy-start-complete', { detail: saved }))
      setFinished(true)
    }
  }

  function back() {
    if (step === 0) return
    setStep(value => value - 1)
  }

  function close() {
    setOpen(false)
    setFinished(false)
  }

  function begin() {
    setStarting(true)
    close()
    startCreation(brief)
  }

  if (!open) return (
    <button className="easy-start-launcher" type="button" onClick={() => { setStep(0); setFinished(false); setStarting(false); setOpen(true) }} aria-label="Abrir assistente de criação">
      <Sparkles size={18} /> <span>Modo fácil</span>
    </button>
  )

  return <div className="easy-start-backdrop" role="dialog" aria-modal="true" aria-label="Assistente de criação">
    <section className="easy-start-card">
      {!finished ? <>
        <div className="easy-start-top">
          <div className="easy-start-brand"><span><Bot size={20} /></span><div><strong>Achados em 1 Min</strong><small>Assistente de criação</small></div></div>
          <button className="easy-start-close" type="button" onClick={close}>Fechar</button>
        </div>
        <div className="easy-start-progress"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
        <div className="easy-start-counter">PASSO {step + 1} DE {steps.length}</div>
        <h2>{current.title}</h2><p className="easy-start-subtitle">{current.subtitle}</p>

        {current.key === 'product' && <div className="easy-start-product-input"><Image size={20} /><input autoFocus value={brief.product} onChange={event => update('product', event.target.value)} onKeyDown={event => event.key === 'Enter' && next()} placeholder="Ex.: tênis de corrida, relógio, suplemento..." /></div>}

        {current.key === 'platform' && <div className="easy-start-options easy-start-platforms">{platforms.map(([label, icon]) => <button className={brief.platform === label ? 'selected' : ''} key={label} type="button" onClick={() => update('platform', label)}><span>{icon}</span><strong>{label}</strong>{brief.platform === label && <Check size={17} />}</button>)}</div>}

        {current.key === 'objective' && <div className="easy-start-options">{objectives.map(([label, text]) => <button className={brief.objective === label ? 'selected' : ''} key={label} type="button" onClick={() => update('objective', label)}><div><strong>{label}</strong><small>{text}</small></div>{brief.objective === label && <Check size={17} />}</button>)}</div>}

        {current.key === 'mode' && <div className="easy-start-options">{modes.map(({ id, icon: Icon, title, text }) => <button className={brief.mode === id ? 'selected' : ''} key={id} type="button" onClick={() => update('mode', id)}><Icon size={22} /><div><strong>{title}</strong><small>{text}</small></div>{brief.mode === id && <Check size={17} />}</button>)}</div>}

        <div className="easy-start-footer"><button className="easy-start-back" type="button" onClick={back} disabled={step === 0}><ChevronLeft size={18} /> Voltar</button><button className="easy-start-next" type="button" disabled={!canContinue} onClick={next}>{step === steps.length - 1 ? 'Preparar minha criação' : 'Continuar'} <ArrowRight size={18} /></button></div>
      </> : <div className="easy-start-finished">
        <div className="easy-start-success"><Check size={30} /></div>
        <span className="easy-start-counter">TUDO PRONTO</span>
        <h2>Deixa o trabalho pesado comigo. 🤝</h2>
        <p>Entendi que você quer divulgar <strong>{brief.product}</strong> no <strong>{brief.platform}</strong> para <strong>{brief.objective.toLowerCase()}</strong>.</p>
        <div className="easy-start-summary"><span><Sparkles size={17} /> A IA escolhe a estratégia, formato e abordagem</span><span><Image size={17} /> As imagens serão preparadas para {brief.platform}</span><span><Play size={17} /> Você aprova antes das etapas que geram mídia</span></div>
        <div className="easy-start-footer"><button className="easy-start-back" type="button" onClick={() => { setFinished(false); setStep(steps.length - 1) }}>Ajustar</button><button className="easy-start-next" type="button" disabled={starting} onClick={begin}>{starting ? 'Preparando...' : 'Começar criação com IA'} <ArrowRight size={18} /></button></div>
      </div>}
    </section>
  </div>
}
