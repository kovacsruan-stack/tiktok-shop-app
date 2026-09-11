const STORAGE_KEY = 'achados-em-1-min:credit-wallet-v1'
const BRL_PER_CREDIT = 0.10
const CREDITS_PER_BRL = 10

const DEFAULT_WALLET = {
  balanceCredits: 0,
  totalAddedBrl: 0,
  totalUsedCredits: 0,
  ledger: [],
}

function read() {
  if (typeof window === 'undefined') return DEFAULT_WALLET
  try {
    return { ...DEFAULT_WALLET, ...JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') }
  } catch {
    return DEFAULT_WALLET
  }
}

function write(value) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)) } catch { return }
  window.dispatchEvent(new CustomEvent('achados:wallet-updated'))
}

export function creditsFromBrl(value) {
  return Math.max(0, Math.round(Number(value || 0) * CREDITS_PER_BRL))
}

export function brlFromCredits(value) {
  return Math.max(0, Number(value || 0) * BRL_PER_CREDIT)
}

export function getWallet() { return read() }

export function addWalletCredits({ amountBrl, reference = 'manual' }) {
  const brl = Math.max(0, Number(amountBrl || 0))
  if (!brl) return read()
  const credits = creditsFromBrl(brl)
  const wallet = read()
  const next = {
    ...wallet,
    balanceCredits: wallet.balanceCredits + credits,
    totalAddedBrl: wallet.totalAddedBrl + brl,
    ledger: [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type: 'credit', amountBrl: brl, credits, reference, createdAt: new Date().toISOString() }, ...wallet.ledger].slice(0, 500),
  }
  write(next)
  return next
}

export function spendWalletCredits({ credits, action = 'uso', provider = '' }) {
  const amount = Math.max(0, Math.ceil(Number(credits || 0)))
  const wallet = read()
  if (amount > wallet.balanceCredits) return { ok: false, wallet, reason: 'insufficient_credits' }
  const next = {
    ...wallet,
    balanceCredits: wallet.balanceCredits - amount,
    totalUsedCredits: wallet.totalUsedCredits + amount,
    ledger: [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type: 'debit', credits: amount, action, provider, createdAt: new Date().toISOString() }, ...wallet.ledger].slice(0, 500),
  }
  write(next)
  return { ok: true, wallet: next }
}

export function getCreditValue() { return { brlPerCredit: BRL_PER_CREDIT, creditsPerBrl: CREDITS_PER_BRL } }
