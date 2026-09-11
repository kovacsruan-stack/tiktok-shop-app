import { spendWalletUsd } from './creditWallet'

const STORAGE_KEY = 'achados-em-1-min:usage-v1'
const BUDGET_KEY = 'achados-em-1-min:budgets-v1'
const MAX_EVENTS = 2000

const DEFAULT_BUDGETS = { openai: 20, google: 10 }

export const COST_RULES = {
  text: { provider: 'openai', label: 'IA / texto', inputPerMillion: 0.20, outputPerMillion: 1.20 },
  webSearch: { provider: 'openai', label: 'Pesquisa na web', perCall: 0.01 },
  image: { provider: 'openai', label: 'Imagem GPT Image 2', low: 0.005, medium: 0.041, high: 0.165 },
  video: { provider: 'google', label: 'Vídeo', perSecond: 0.10 },
  fileSearch: { provider: 'openai', label: 'Busca no conhecimento', perCall: 0.0025 },
}

const ACTION_LABELS = {
  discovery: 'Pesquisa de produtos',
  product: 'Análise de produto',
  creative: 'Gerar ideia',
  model: 'Escolher modelo',
  quality: 'Avaliar imagem',
  copy: 'Gerar copy',
  videoScript: 'Gerar roteiro',
  performance: 'Analisar resultados',
  copilot: 'Copiloto IA',
  knowledge: 'Consultar conhecimento',
  image: 'Gerar imagem',
  video: 'Gerar vídeo',
}

function read(key, fallback) {
  if (typeof window === 'undefined') return fallback
  try { return JSON.parse(window.localStorage.getItem(key) || JSON.stringify(fallback)) } catch { return fallback }
}

function write(key, value) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { return }
}

export function getUsageEvents() { return read(STORAGE_KEY, []) }
export function getBudgets() { return { ...DEFAULT_BUDGETS, ...read(BUDGET_KEY, {}) } }
export function setBudgets(value) { write(BUDGET_KEY, { ...DEFAULT_BUDGETS, ...value }); return getBudgets() }

export function estimateTextCost(inputTokens = 0, outputTokens = 0) {
  return (Number(inputTokens || 0) / 1_000_000) * COST_RULES.text.inputPerMillion + (Number(outputTokens || 0) / 1_000_000) * COST_RULES.text.outputPerMillion
}

export function estimateImageCost(quality = 'medium', size = '1024x1536') {
  const rule = COST_RULES.image
  const base = rule[quality] || rule.medium
  if (size === '1024x1024') return quality === 'low' ? 0.006 : quality === 'high' ? 0.211 : 0.053
  return base
}

export function estimateVideoCost(seconds = 8, perSecond = COST_RULES.video.perSecond) {
  return Math.max(0, Number(seconds || 0)) * Number(perSecond || 0)
}

export function estimateAction(action, details = {}) {
  if (action === 'image') return estimateImageCost(details.quality, details.size)
  if (action === 'video') return estimateVideoCost(details.seconds, details.perSecond)
  if (action === 'discovery') return estimateTextCost(details.inputTokens || 5000, details.outputTokens || 1200) + (Number(details.searchCalls || 1) * COST_RULES.webSearch.perCall)
  if (action === 'knowledge') return estimateTextCost(details.inputTokens || 1500, details.outputTokens || 500) + COST_RULES.fileSearch.perCall
  return estimateTextCost(details.inputTokens || 1800, details.outputTokens || 500)
}

export function recordUsage({ action, provider = '', costUsd = 0, estimated = true, details = {} }) {
  const normalizedCost = Math.max(0, Number(costUsd || 0))
  const walletCharge = normalizedCost > 0 ? spendWalletUsd({ amountUsd: normalizedCost, action, provider }) : { ok: true }
  const event = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    label: ACTION_LABELS[action] || action,
    provider,
    costUsd: normalizedCost,
    estimated: Boolean(estimated),
    walletDebited: Boolean(walletCharge.ok),
    walletReason: walletCharge.reason || '',
    details,
    createdAt: new Date().toISOString(),
  }
  const events = [event, ...getUsageEvents()].slice(0, MAX_EVENTS)
  write(STORAGE_KEY, events)
  window.dispatchEvent(new CustomEvent('achados:usage-updated'))
  return event
}

export function clearUsage() { write(STORAGE_KEY, []); window.dispatchEvent(new CustomEvent('achados:usage-updated')) }

export function getUsageSummary() {
  const events = getUsageEvents()
  const budgets = getBudgets()
  const monthKey = new Date().toISOString().slice(0, 7)
  const monthEvents = events.filter(event => String(event.createdAt || '').slice(0, 7) === monthKey)
  const total = monthEvents.reduce((sum, event) => sum + Number(event.costUsd || 0), 0)
  const byAction = monthEvents.reduce((acc, event) => { acc[event.action] = (acc[event.action] || 0) + Number(event.costUsd || 0); return acc }, {})
  const byProvider = monthEvents.reduce((acc, event) => { acc[event.provider] = (acc[event.provider] || 0) + Number(event.costUsd || 0); return acc }, {})
  return {
    monthKey,
    total,
    byAction,
    byProvider,
    budgets,
    remaining: { openai: Math.max(0, budgets.openai - Number(byProvider.openai || 0)), google: Math.max(0, budgets.google - Number(byProvider.google || 0)) },
    events: monthEvents,
  }
}

export function actionLabel(action) { return ACTION_LABELS[action] || action }
