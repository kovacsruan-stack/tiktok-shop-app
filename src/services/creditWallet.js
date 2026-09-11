const STORAGE_KEY = 'achados-em-1-min:credit-wallet-v2'
const CREDITS_PER_USD = 100
const USD_PER_CREDIT = 1 / CREDITS_PER_USD
const USD_BRL_REFERENCE = 5.1149

const DEFAULT_WALLET = {
  balanceCredits: 0,
  balanceUsd: 0,
  totalAddedUsd: 0,
  totalUsedCredits: 0,
  totalUsedUsd: 0,
  ledger: [],
}

function read() {
  if (typeof window === 'undefined') return DEFAULT_WALLET
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}')
    return { ...DEFAULT_WALLET, ...stored }
  } catch {
    return DEFAULT_WALLET
  }
}

function write(value) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)) } catch { return }
  window.dispatchEvent(new CustomEvent('achados:wallet-updated'))
}

export function creditsFromUsd(value) {
  return Math.max(0, Math.round(Number(value || 0) * CREDITS_PER_USD))
}

export function usdFromCredits(value) {
  return Math.max(0, Number(value || 0) * USD_PER_CREDIT)
}

export function brlFromUsd(value) {
  return Math.max(0, Number(value || 0) * USD_BRL_REFERENCE)
}

export function usdFromBrl(value) {
  return Math.max(0, Number(value || 0) / USD_BRL_REFERENCE)
}

export function getWallet() { return read() }

export function addWalletUsd({ amountUsd, reference = 'manual' }) {
  const usd = Math.max(0, Number(amountUsd || 0))
  if (!usd) return read()
  const credits = creditsFromUsd(usd)
  const wallet = read()
  const next = {
    ...wallet,
    balanceCredits: wallet.balanceCredits + credits,
    balanceUsd: wallet.balanceUsd + usd,
    totalAddedUsd: wallet.totalAddedUsd + usd,
    ledger: [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type: 'credit', amountUsd: usd, credits, reference, createdAt: new Date().toISOString() }, ...wallet.ledger].slice(0, 500),
  }
  write(next)
  return next
}

export function spendWalletUsd({ amountUsd, action = 'uso', provider = '' }) {
  const usd = Math.max(0, Number(amountUsd || 0))
  const credits = creditsFromUsd(usd)
  const wallet = read()
  if (usd > wallet.balanceUsd + 1e-9) return { ok: false, wallet, reason: 'insufficient_credits' }
  const next = {
    ...wallet,
    balanceCredits: Math.max(0, wallet.balanceCredits - credits),
    balanceUsd: Math.max(0, wallet.balanceUsd - usd),
    totalUsedCredits: wallet.totalUsedCredits + credits,
    totalUsedUsd: wallet.totalUsedUsd + usd,
    ledger: [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type: 'debit', credits, amountUsd: usd, action, provider, createdAt: new Date().toISOString() }, ...wallet.ledger].slice(0, 500),
  }
  write(next)
  return { ok: true, wallet: next }
}

export function getCreditValue() {
  return {
    creditsPerUsd: CREDITS_PER_USD,
    usdPerCredit: USD_PER_CREDIT,
    usdBrlReference: USD_BRL_REFERENCE,
  }
}
