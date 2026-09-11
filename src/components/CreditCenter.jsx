import { useEffect, useState } from 'react'
import { ExternalLink, Info, Plus, WalletCards } from 'lucide-react'
import { brlFromUsd, creditsFromUsd, getCreditValue, getWallet } from '../services/creditWallet'
import { getUsageSummary } from '../services/usageTracker'

const moneyUsd = value => `US$ ${Number(value || 0).toFixed(4)}`
const moneyBrl = value => `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`

export default function CreditCenter() {
  const [wallet, setWallet] = useState(getWallet())
  const [summary, setSummary] = useState(getUsageSummary())
  const [amount, setAmount] = useState('10')
  const [showInfo, setShowInfo] = useState(false)
  const creditValue = getCreditValue()

  useEffect(() => {
    const refresh = () => { setWallet(getWallet()); setSummary(getUsageSummary()) }
    window.addEventListener('achados:wallet-updated', refresh)
    window.addEventListener('achados:usage-updated', refresh)
    return () => {
      window.removeEventListener('achados:wallet-updated', refresh)
      window.removeEventListener('achados:usage-updated', refresh)
    }
  }, [])

  const previewUsd = Math.max(0, Number(amount || 0))
  const previewCredits = creditsFromUsd(previewUsd)

  return <section className="credit-center">
    <div className="credit-header">
      <div className="credit-title-wrap">
        <div className="credit-title-icon"><WalletCards size={20} /></div>
        <div><span className="eyebrow">CARTEIRA</span><h2>Créditos do Achados</h2><p>O crédito é calculado em dólar e acompanha o custo estimado das APIs.</p></div>
      </div>
      <button className="credit-info-button" type="button" onClick={() => setShowInfo(true)}><Info size={15} /> Como funciona</button>
    </div>

    <div className="credit-balance-card">
      <div><span>Saldo disponível</span><strong>{wallet.balanceCredits.toLocaleString('pt-BR')}</strong><small>créditos</small></div>
      <div className="credit-balance-value"><span>Saldo em dólar</span><strong>{moneyUsd(wallet.balanceUsd)}</strong><small>valor usado para controlar o consumo</small></div>
    </div>

    <div className="credit-provider-area credit-provider-spend">
      <div><span>Gasto OpenAI neste mês</span><strong>{moneyUsd(summary.byProvider.openai || 0)}</strong><small>Texto, pesquisa e imagens</small></div>
      <div><span>Gasto Google neste mês</span><strong>{moneyUsd(summary.byProvider.google || 0)}</strong><small>Vídeos e serviços Google</small></div>
      <div><span>Total das APIs</span><strong>{moneyUsd(summary.total)}</strong><small>{summary.events.length} ações registradas</small></div>
    </div>

    <div className="credit-topup">
      <div className="credit-topup-copy"><span className="eyebrow">ADICIONAR SALDO</span><h3>Quanto você quer reservar?</h3><p>O valor é definido em USD para acompanhar diretamente os custos das APIs.</p></div>
      <label>Valor em USD<input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} /></label>
      <div className="credit-preview"><span>Você receberá</span><strong>{previewCredits.toLocaleString('pt-BR')} créditos</strong><small>{moneyUsd(previewUsd)} • aprox. {moneyBrl(brlFromUsd(previewUsd))}</small></div>
      <button className="primary credit-topup-button" type="button" onClick={() => setShowInfo(true)}><Plus size={16} /> Continuar</button>
    </div>

    <div className="credit-notice"><Info size={16} /><span>O custo de cada ação é registrado em dólar. Isso é uma estimativa interna e <strong>não consulta nem transfere dinheiro automaticamente</strong> para o billing da OpenAI ou Google.</span></div>

    <div className="credit-provider-area"><span>Referência cambial</span><div className="credit-provider-links"><span>1 USD ≈ {moneyBrl(creditValue.usdBrlReference)}</span><a href="https://platform.openai.com/settings/organization/billing" target="_blank" rel="noreferrer">OpenAI <ExternalLink size={13} /></a><a href="https://aistudio.google.com/billing" target="_blank" rel="noreferrer">Google <ExternalLink size={13} /></a></div></div>

    {showInfo && <div className="credit-dialog-backdrop" role="presentation"><div className="credit-dialog" role="dialog" aria-modal="true" aria-label="Pagamento de créditos">
      <div className="credit-dialog-head"><div><span className="eyebrow">CARTEIRA</span><h3>Como funciona o saldo</h3></div><button className="icon-button" type="button" onClick={() => setShowInfo(false)} aria-label="Fechar">×</button></div>
      <p>O Achados usa o dólar como unidade financeira porque as APIs são cobradas em USD. A regra interna é 100 créditos = US$ 1,00.</p>
      <p>Quando uma ação é registrada, o custo estimado em USD é debitado da carteira e também aparece separado por provider: OpenAI ou Google.</p>
      <div className="credit-dialog-actions"><button className="secondary" type="button" onClick={() => setShowInfo(false)}>Fechar</button></div>
    </div></div>}
  </section>
}
