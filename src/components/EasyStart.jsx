import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Bot, Check, ChevronLeft, Image, MessageCircle, Play, Sparkles, WandSparkles } from 'lucide-react'

const STORAGE_KEY = 'achados-em-1-min:easy-start-v2'
const steps = [
  { title: 'O que você quer divulgar?', subtitle: 'Digite o produto. A primeira prioridade é encontrar uma imagem real e confiável dele.', key: 'product' },
  { title: 'Qual é o objetivo?', subtitle: 'A IA usa isso para montar a estratégia, as imagens, o vídeo e o conteúdo para publicação.', key: 'objective' },
]
const objectives = [['Vender', 'Transformar atenção em vendas.'], ['Explicar', 'Mostrar como o produto funciona.'], ['Viralizar', 'Criar uma abordagem forte para chamar atenção.'], ['Testar', 'Experimentar uma abordagem diferente.']]
const DEFAULT_PLATFORM = 'Instagram'
const DEFAULT_MODE = 'automatic'
function readBrief() { try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null') } catch { return null } }
function nativeSetInputValue(input, value) { if (!input) return; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set; setter?.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })) }
function clickButtonWithText(text, root = document) { const normalized = String(text).trim().toLowerCase(); const button = [...root.querySelectorAll('button')].find(item => item.textContent?.trim().toLowerCase().includes(normalized)); button?.click(); return Boolean(button) }
function findProductCard(name) { const normalized = name.trim().toLowerCase(); return [...document.querySelectorAll('.saved-product-card, .discovery-result-card')].find(card => card.textContent?.toLowerCase().includes(normalized)) }
function openProducts() { const button = [...document.querySelectorAll('button.nav-item')].find(item => item.textContent?.includes('Produtos')); button?.click() }
function finishNavigation(brief) { window.setTimeout(() => { const objectiveButton = [...document.querySelectorAll('button')].find(item => item.textContent?.trim() === brief.objective); objectiveButton?.click(); clickButtonWithText('Criar com IA'); window.localStorage.setItem('achados-em-1-min:easy-phase', 'strategy'); window.dispatchEvent(new CustomEvent('easy-phase-change')) }, 650) }
function startCreation(brief) {
  openProducts()
  window.setTimeout(() => {
    clickButtonWithText('Procurar com IA')
    window.setTimeout(() => {
      const queryInput = [...document.querySelectorAll('input')].find(input => input.placeholder?.includes('tênis de corrida') || input.getAttribute('aria-label')?.toLowerCase().includes('produto'))
      if (!queryInput) return
      nativeSetInputValue(queryInput, brief.product)
      clickButtonWithText('Pesquisar produtos')
      window.setTimeout(() => {
        let card = findProductCard(brief.product)
        if (card?.classList.contains('discovery-result-card')) card.querySelector('button')?.click()
        window.setTimeout(() => {
          card = findProductCard(brief.product)
          const useButton = card?.querySelector('.saved-product-actions .primary')
          if (useButton) { useButton.click(); finishNavigation(brief); return }
          clickButtonWithText('Cadastrar manualmente')
          window.setTimeout(() => {
            const nameInput = [...document.querySelectorAll('input')].find(input => input.placeholder?.includes('Mini aspirador') || input.previousElementSibling?.textContent?.includes('Nome do produto'))
            nativeSetInputValue(nameInput, brief.product)
            clickButtonWithText('Salvar produto')
            window.setTimeout(() => { findProductCard(brief.product)?.querySelector('.saved-product-actions .primary')?.click(); finishNavigation(brief) }, 900)
          }, 250)
        }, 900)
      }, 2200)
    }, 250)
  }, 450)
}
export default function EasyStart() {
  const [open, setOpen] = useState(false); const [step, setStep] = useState(0); const [brief, setBrief] = useState(() => readBrief() || { product: '', platform: DEFAULT_PLATFORM, objective: '', mode: DEFAULT_MODE }); const [finished, setFinished] = useState(false); const [starting, setStarting] = useState(false)
  useEffect(() => { if (readBrief()) return; const timer = window.setTimeout(() => setOpen(true), 700); return () => window.clearTimeout(timer) }, [])
  const current = steps[step]; const canContinue = useMemo(() => current.key === 'product' ? brief.product.trim().length >= 2 : Boolean(brief.objective), [brief, current])
  function update(key, value) { setBrief(previous => ({ ...previous, [key]: value })) }
  function next() { if (!canContinue) return; if (step < steps.length - 1) setStep(value => value + 1); else { const saved = { ...brief, platform: brief.platform || DEFAULT_PLATFORM, mode: brief.mode || DEFAULT_MODE, createdAt: new Date().toISOString() }; window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); window.localStorage.setItem('achados-em-1-min:easy-brief', JSON.stringify(saved)); window.localStorage.setItem('achados-em-1-min:easy-phase', 'strategy'); window.dispatchEvent(new CustomEvent('easy-start-complete', { detail: saved })); setFinished(true) } }
  function back() { if (step > 0) setStep(value => value - 1) }
  function close() { setOpen(false); setFinished(false) }
  function begin() { setStarting(true); close(); startCreation(brief) }
  const isManual = brief.mode === 'manual'
  if (!open) return <button className="easy-start-launcher" type="button" onClick={() => { setStep(0); setFinished(false); setStarting(false); setOpen(true) }} aria-label="Abrir assistente de criação"><Sparkles size={18} /> <span>Modo fácil</span></button>
  return <div className="easy-start-backdrop" role="dialog" aria-modal="true" aria-label="Assistente de criação"><section className="easy-start-card">
    {!finished ? <>
      <div className="easy-start-top"><div className="easy-start-brand"><span><Bot size={20} /></span><div><strong>Achados em 1 Min</strong><small>Assistente de criação</small></div></div><button className="easy-start-close" type="button" onClick={close}>Fechar</button></div>
      <div className="easy-start-progress"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div><div className="easy-start-counter">PASSO {step + 1} DE {steps.length}</div><h2>{current.title}</h2><p className="easy-start-subtitle">{current.subtitle}</p>
      {current.key === 'product' && <div className="easy-start-product-input"><Image size={20} /><input autoFocus value={brief.product} onChange={event => update('product', event.target.value)} onKeyDown={event => event.key === 'Enter' && next()} placeholder="Ex.: tênis de corrida, relógio, cafeteira..." /></div>}
      {current.key === 'objective' && <div className="easy-start-options">{objectives.map(([label, text]) => <button className={brief.objective === label ? 'selected' : ''} key={label} type="button" onClick={() => update('objective', label)}><div><strong>{label}</strong><small>{text}</small></div>{brief.objective === label && <Check size={17} />}</button>)}</div>}
      <div className="easy-start-footer"><button className="easy-start-back" type="button" onClick={back} disabled={step === 0}><ChevronLeft size={18} /> Voltar</button><button className="easy-start-next" type="button" disabled={!canContinue} onClick={next}>{step === steps.length - 1 ? 'Preparar minha criação' : 'Continuar'} <ArrowRight size={18} /></button></div>
    </> : <div className="easy-start-finished"><div className="easy-start-success"><Check size={30} /></div><span className="easy-start-counter">TUDO PRONTO</span><h2>{isManual ? 'Tudo pronto para você personalizar. ✨' : 'Deixa o trabalho pesado comigo. 🤝'}</h2><p>Vou encontrar <strong>{brief.product}</strong>, priorizar uma imagem real, preparar a estratégia e criar o conteúdo para você aprovar.</p><div className="easy-start-summary">{isManual ? <><span><MessageCircle size={17} /> Você terá mais controle sobre as próximas decisões.</span><span><Image size={17} /> A imagem real do produto vem antes da geração.</span><span><Play size={17} /> Você decide quando avançar.</span></> : <><span><Sparkles size={17} /> A IA escolhe estratégia, formato, cenas e abordagem.</span><span><Image size={17} /> Primeiro encontramos e preservamos a referência real do produto.</span><span><Play size={17} /> Depois: imagem, vídeo e copy para publicar.</span></>}</div><div className="easy-start-footer"><button className="easy-start-back" type="button" onClick={() => { setFinished(false); setStep(steps.length - 1) }}>Ajustar</button><button className="easy-start-next" type="button" disabled={starting} onClick={begin}>{starting ? 'Preparando...' : isManual ? 'Continuar personalização' : 'Começar criação com IA'} <ArrowRight size={18} /></button></div></div>}
  </section></div>
}
