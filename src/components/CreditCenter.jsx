import { useEffect, useState } from 'react'
import { ExternalLink, Info, Plus, WalletCards } from 'lucide-react'
import { brlFromCredits, creditsFromBrl, getCreditValue, getWallet } from '../services/creditWallet'

const money = value => `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`

export default function CreditCenter() {
  const [wallet, setWallet] = useState(getWallet())
  const [amount, setAmount] = useState('50')
  const [showInfo, setShowInfo] = useState(false)
  const creditValue = getCreditValue()

  useEffect(() => {
    const refresh = () => setWallet(getWallet())
    window.addEventListener('achados:wallet-updated', refresh)
    return () => window.removeEventListener('achados:wallet-updated', refresh)
  }, [])

  const previewCredits = creditsFromBrl(amount)

  return <section className="credit-center">
    <div className="credit-header">
      <div className="credit-title-wrap">
        <div className="credit-title-icon"><WalletCards size={20} /></div>
        <div><span className="eyebrow">CARTEIRA</span><h2>Créditos do Achados</h2><p>Controle o quanto suas criações podem consumir.</p></div>
      </div>
      <button className="credit-info-button" type="button" onClick={() => setShowInfo(true)}><Info size={15} /> Como funciona</button>
    </div>

    <div className="credit-balance-card">
      <div><span>Saldo disponível</span><strong>{wallet.balanceCredits.toLocaleString('pt-BR')}</strong><small>créditos</small></div>
      <div className="credit-balance-value"><span>Valor reservado</span><strong>{money(brlFromCredits(wallet.balanceCredits))}</strong><small>referência interna</small></div>
    </div>

    <div className="credit-topup">
      <div className="credit-topup-copy"><span className="eyebrow">ADICIONAR SALDO</span><h3>Quanto você quer colocar?</h3><p>O valor será convertido em créditos internos.</p></div>
      <label>Valor em reais<input type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} /></label>
      <div className="credit-preview"><span>Você receberá</span><strong>{previewCredits.toLocaleString('pt-BR')} créditos</strong><small>R$ 1 = {creditValue.creditsPerBrl} créditos</small></div>
      <button className="primary credit-topup-button" type="button" onClick={() => setShowInfo(true)}><Plus size={16} /> Continuar</button>
    </div>

    <div className="credit-notice"><Info size={16} /><span>Esta é uma carteira interna. O saldo do Achados <strong>não é o saldo financeiro</strong> da OpenAI ou Google.</span></div>

    <div className="credit-provider-area">
      <span>Faturamento das APIs</span>
      <div className="credit-provider-links">
        <a href="https://platform.openai.com/settings/organization/billing" target="_blank" rel="noreferrer">OpenAI <ExternalLink size={13} /></a>
        <a href="https://aistudio.google.com/billing" target="_blank" rel="noreferrer">Google <ExternalLink size={13} /></a>
      </div>
    </div>

    {showInfo && <div className="credit-dialog-backdrop" role="presentation"><div className="credit-dialog" role="dialog" aria-modal="true" aria-label="Pagamento de créditos">
      <div className="credit-dialog-head"><div><span className="eyebrow">CARTEIRA</span><h3>Como funciona o saldo</h3></div><button className="icon-button" type="button" onClick={() => setShowInfo(false)} aria-label="Fechar">×</button></div>
      <p>O Achados já está preparado para trabalhar com créditos internos. Um pagamento real só deve virar créditos depois que um gateway confirmar o pagamento no servidor.</p>
      <p>Exemplo: um pagamento confirmado de R$ 50 poderá gerar 500 créditos. Depois, cada ação poderá consumir créditos conforme o custo estimado.</p>
      <div className="credit-dialog-actions"><button className="secondary" type="button" onClick={() => setShowInfo(false)}>Fechar</button></div>
    </div></div>}
  </section>
}
