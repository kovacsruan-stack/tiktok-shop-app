import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

function positiveFiniteNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const DEFAULT_CREDITS = positiveFiniteNumber(process.env.DEFAULT_AI_CREDITS, 50)
const MAX_CREDITS = Math.max(DEFAULT_CREDITS, positiveFiniteNumber(process.env.MAX_AI_CREDITS, 100000))
const dataDir = path.resolve(process.env.AI_CREDITS_DATA_DIR || '.data')
const storePath = path.join(dataDir, 'ai-credits.json')
const balances = new Map()
const reservations = new Map()

const TASK_COSTS = Object.freeze({ productResearch: 2, creative: 3, model: 2, quality: 4, copy: 2, videoScript: 3, performance: 2, copilot: 1, knowledge: 2 })
const MEDIA_COSTS = Object.freeze({ image: 4, videoPerSecond: 10, videoVoice: 2 })

function normalizeUserId(userId) {
  const value = String(userId || '').trim()
  return value && value !== 'anonymous' ? value.slice(0, 160) : 'anonymous'
}

export function getAuthenticatedPanelUserId(accessToken = process.env.APP_ACCESS_TOKEN) {
  const token = String(accessToken || '').trim()
  return token ? `panel:${crypto.createHash('sha256').update(token).digest('hex').slice(0, 32)}` : 'anonymous'
}

function serializeStore() {
  return JSON.stringify({ balances: Object.fromEntries(balances), reservations: Object.fromEntries(reservations) })
}

function persistStore() {
  try {
    fs.mkdirSync(dataDir, { recursive: true })
    const tempPath = `${storePath}.${process.pid}.tmp`
    fs.writeFileSync(tempPath, serializeStore(), 'utf8')
    fs.renameSync(tempPath, storePath)
  } catch (error) {
    if (process.env.NODE_ENV === 'test') return
    console.warn(`Não foi possível persistir créditos em ${storePath}: ${error.message}`)
  }
}

function loadStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'))
    for (const [id, credits] of Object.entries(parsed?.balances || {})) {
      const value = Number(credits)
      if (Number.isFinite(value)) balances.set(id, Math.max(0, Math.min(MAX_CREDITS, value)))
    }
    for (const [id, reservation] of Object.entries(parsed?.reservations || {})) {
      if (reservation && typeof reservation === 'object' && Number.isFinite(Number(reservation.cost)) && reservation.status === 'reserved') reservations.set(id, reservation)
    }
  } catch (error) {
    if (error?.code !== 'ENOENT' && process.env.NODE_ENV !== 'test') console.warn(`Não foi possível carregar créditos persistidos: ${error.message}`)
  }
}
loadStore()

export function getAiTaskCost(task) { return TASK_COSTS[task] || 1 }
export function getMediaCreditCost(type, { durationSeconds = 8, voice = false, quantity = 1 } = {}) {
  if (type === 'image') return Math.max(1, Math.ceil(Number(quantity) || 1)) * MEDIA_COSTS.image
  if (type === 'video') return Math.max(1, Math.ceil(Number(durationSeconds) || 8) * MEDIA_COSTS.videoPerSecond + (voice ? MEDIA_COSTS.videoVoice : 0))
  return 1
}
export function getCreditCatalog() { return [
  { id: 'product', label: 'Pesquisa de produto', description: 'Análise e inteligência para encontrar o melhor caminho.', credits: TASK_COSTS.productResearch },
  { id: 'creative', label: 'Estratégia', description: 'Planejamento criativo completo para a campanha.', credits: TASK_COSTS.creative },
  { id: 'model', label: 'Modelo', description: 'Seleção automática do modelo mais adequado para a criação.', credits: TASK_COSTS.model },
  { id: 'quality', label: 'Verificação de qualidade', description: 'Verificação antes de liberar a próxima etapa.', credits: TASK_COSTS.quality },
  { id: 'copy', label: 'Publicação', description: 'Legenda, CTA e hashtags.', credits: TASK_COSTS.copy },
  { id: 'video-script', label: 'Roteiro de vídeo', description: 'Estrutura e direção das cenas do vídeo.', credits: TASK_COSTS.videoScript },
  { id: 'performance', label: 'Resultados', description: 'Análise de desempenho e aprendizados.', credits: TASK_COSTS.performance },
  { id: 'copilot', label: 'Assistente', description: 'Ajuda contextual durante a criação.', credits: TASK_COSTS.copilot },
  { id: 'knowledge', label: 'Pesquisa', description: 'Pesquisa para apoiar a criação.', credits: TASK_COSTS.knowledge },
  { id: 'image', label: 'Imagem', description: 'Geração de uma imagem em qualidade média.', credits: MEDIA_COSTS.image },
  { id: 'video-silent', label: 'Vídeo sem voz', description: 'Vídeo de 8s, sem narração.', credits: getMediaCreditCost('video', { durationSeconds: 8 }) },
  { id: 'video-voice', label: 'Vídeo com voz', description: 'Vídeo de 8s com narração.', credits: getMediaCreditCost('video', { durationSeconds: 8, voice: true }) },
] }
export function getAiCredits(userId = 'anonymous') {
  const id = normalizeUserId(userId)
  if (!balances.has(id)) { balances.set(id, Math.min(DEFAULT_CREDITS, MAX_CREDITS)); persistStore() }
  return { userId: id, credits: balances.get(id) }
}
export const getAiCreditBalance = (userId = 'anonymous') => getAiCredits(userId).credits
function consumeCredits(userId, cost, task, message = 'Créditos insuficientes para esta geração.') {
  const id = normalizeUserId(userId)
  const safeCost = Math.max(1, Number(cost) || 1)
  const current = getAiCredits(id).credits
  if (current < safeCost) throw Object.assign(new Error(message), { code: 'AI_CREDITS_INSUFFICIENT', status: 402, requiredCredits: safeCost, availableCredits: current })
  const remaining = current - safeCost
  balances.set(id, remaining)
  persistStore()
  return { userId: id, task, cost: safeCost, remaining, balance: remaining }
}
export function consumeAiCredits(userId, task) { return consumeCredits(userId, getAiTaskCost(task), task, 'Créditos de IA insuficientes para esta tarefa.') }
export function consumeMediaCredits(userId, type, options = {}) { return consumeCredits(userId, getMediaCreditCost(type, options), type) }
export function reserveMediaCredits(userId, type, options = {}, reservationId = '') {
  const reservation = consumeMediaCredits(userId, type, options)
  const id = String(reservationId || `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`).slice(0, 180)
  reservations.set(id, { ...reservation, reservationId: id, status: 'reserved', createdAt: new Date().toISOString(), options: { ...options } })
  persistStore()
  return reservations.get(id)
}
export function linkCreditReservation(reservationId, externalId) { const reservation = reservations.get(String(reservationId || '')); if (!reservation || !externalId) return null; reservation.externalId = String(externalId).slice(0, 180); persistStore(); return reservation }
export function getCreditReservation(reservationId) { const id = String(reservationId || ''); return reservations.get(id) || [...reservations.values()].find(item => item.externalId === id) || null }
export function commitCreditReservation(reservationId) { const reservation = getCreditReservation(reservationId); if (!reservation) return null; reservation.status = 'committed'; reservations.delete(reservation.reservationId); persistStore(); return reservation }
export function refundCreditReservation(reservationId) { const reservation = getCreditReservation(reservationId); if (!reservation) return null; const current = getAiCredits(reservation.userId).credits; const refunded = Math.min(MAX_CREDITS, current + reservation.cost); balances.set(reservation.userId, refunded); reservation.status = 'refunded'; reservations.delete(reservation.reservationId); persistStore(); return { ...reservation, credits: refunded } }
export function refundAiCredits(userId, task) { const id = normalizeUserId(userId); const cost = getAiTaskCost(task); const current = getAiCredits(id).credits; const refunded = Math.min(MAX_CREDITS, current + cost); balances.set(id, refunded); persistStore(); return { userId: id, task, refunded: cost, credits: refunded } }
export function refundMediaCredits(userId, type, options = {}) { const id = normalizeUserId(userId); const cost = getMediaCreditCost(type, options); const current = getAiCredits(id).credits; const refunded = Math.min(MAX_CREDITS, current + cost); balances.set(id, refunded); persistStore(); return { userId: id, task: type, refunded: cost, credits: refunded } }
export function resetAiCredits(userId, credits = DEFAULT_CREDITS) { const id = normalizeUserId(userId); const value = Math.max(0, Math.min(MAX_CREDITS, Number(credits) || 0)); balances.set(id, value); persistStore(); return { userId: id, credits: value } }
export function resetAiCreditsForTests() { balances.clear(); reservations.clear(); persistStore() }
export const AI_CREDIT_COSTS = Object.freeze({ ...TASK_COSTS, ...MEDIA_COSTS })
