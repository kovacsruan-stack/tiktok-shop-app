import { useEffect, useState } from 'react'
import { ExternalLink, Info, Plus, WalletCards } from 'lucide-react'
import { addWalletCredits, brlFromCredits, creditsFromBrl, getCreditValue, getWallet } from '../services/creditWallet'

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
      <div><span className="eyebrow">CARTEIRA</span><h2>Créditos do Achados</h2><p>Use créditos internos para controlar quanto cada criação pode consumir.</p></div>
      <WalletCards size={22} />
    </div>

    <div className="credit-summary">
      <div><span>Saldo atual</span><strong>{wallet.balanceCredits.toLocaleString('pt-BR')} créditos</strong><small>Valor de referência: {money(brlFromCredits(wallet.balanceCredits))}</small></div>
      <div><span>Conversão definida</span><strong>R$ 1 = {creditValue.creditsPerBrl} créditos</strong><small>Ex.: R$ 50 = 500 créditos</small></div>
    </div>

    <div className="credit-topup">
      <div><strong>Adicionar saldo</strong><span>Escolha quanto pretende reservar para o uso do aplicativo.</span></div>
      <label>Valor em reais<input type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} /></label>
      <div className="credit-preview"><Plus size={16} /><strong>{previewCredits.toLocaleString('pt-BR')} créditos</strong><span>equivalente a {money(amount)}</span></div>
      <button className="primary" type="button" onClick={() => setShowInfo(true)}>Continuar para pagamento</button>
    </div>

    <div className="credit-notice"><Info size={16} /><span>Os créditos do Achados são uma carteira interna. Eles <strong>não são enviados automaticamente</strong> para a OpenAI ou Google e não substituem o saldo de faturamento dessas empresas.</span></div>

    <div className="credit-provider-links">
      <a href="https://platform.openai.com/settings/organization/billing" target="_blank" rel="noreferrer">Abrir faturamento OpenAI <ExternalLink size={14} /></a>
      <a href="https://aistudio.google.com/billing" target="_blank" rel="noreferrer">Abrir faturamento Google <ExternalLink size={14} /></a>
    </div>

    {showInfo && <div className="credit-dialog-backdrop" role="presentation"><div className="credit-dialog" role="dialog" aria-modal="true" aria-label="Pagamento de créditos">
      <h3>Como o saldo funcionará</h3>
      <p>O aplicativo já tem a carteira e a conversão de créditos preparadas. Para transformar um pagamento real em créditos, ainda é necessário conectar um gateway de pagamento e receber a confirmação do pagamento por servidor.</p>
      <p>Depois disso, um pagamento confirmado de R$ 50, por exemplo, poderá virar 500 créditos automaticamente. O uso dos créditos poderá bloquear uma ação quando não houver saldo suficiente.</p>
      <div className="credit-dialog-actions"><button className="secondary" type="button" onClick={() => setShowInfo(false)}>Fechar</button></div>
    </div></div>}
  </section>
}
