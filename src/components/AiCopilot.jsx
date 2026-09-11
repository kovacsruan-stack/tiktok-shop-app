import { useMemo, useState } from 'react'
import { Bot, Send, Sparkles } from 'lucide-react'
import { aiBrain } from '../services/aiBrain'

export default function AiCopilot({ context = {} }) {
  const [message, setMessage] = useState('')
  const [answer, setAnswer] = useState('')
  const [actions, setActions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const suggestions = useMemo(() => [
    'Qual produto devo testar primeiro?',
    'Como melhorar a próxima criação?',
    'Qual hook faz mais sentido agora?',
  ], [])

  async function ask(value = message) {
    const prompt = String(value || '').trim()
    if (!prompt || loading) return
    setLoading(true)
    setError('')
    try {
      const result = await aiBrain.copilot(prompt, context)
      setAnswer(result?.copilot?.answer || '')
      setActions(result?.copilot?.actions || [])
      setMessage('')
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível falar com a IA.')
    } finally {
      setLoading(false)
    }
  }

  return <section className="ai-copilot">
    <div className="ai-copilot-header">
      <div className="ai-copilot-icon"><Bot size={20} /></div>
      <div><span className="eyebrow">COPILOTO IA</span><h2>Decida o próximo passo</h2><p>A IA usa o contexto atual do projeto para orientar produto, criação e performance.</p></div>
    </div>

    <div className="ai-copilot-suggestions">
      {suggestions.map(item => <button key={item} type="button" onClick={() => ask(item)}>{item}</button>)}
    </div>

    {(answer || actions.length > 0) && <div className="ai-copilot-answer">
      <div className="ai-copilot-answer-label"><Sparkles size={14} /> Resposta</div>
      <p>{answer}</p>
      {actions.length > 0 && <ul>{actions.map(action => <li key={action}>{action}</li>)}</ul>}
    </div>}

    {error && <div className="ai-copilot-error">{error}</div>}

    <form className="ai-copilot-form" onSubmit={event => { event.preventDefault(); ask() }}>
      <input value={message} onChange={event => setMessage(event.target.value)} placeholder="Pergunte qualquer coisa sobre o projeto..." disabled={loading} />
      <button className="primary" type="submit" disabled={loading || !message.trim()}><Send size={15} /> {loading ? 'Pensando...' : 'Perguntar'}</button>
    </form>
  </section>
}
