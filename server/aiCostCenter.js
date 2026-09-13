import fs from 'node:fs'
import path from 'node:path'
import { hasRedis, redisGet, redisSet, redisDelete } from './redisStore.js'

const COST_RATES = {
  gemini: {
    inputPerMillionTokens: Number(process.env.GEMINI_INPUT_COST_PER_MILLION || 0),
    outputPerMillionTokens: Number(process.env.GEMINI_OUTPUT_COST_PER_MILLION || 0),
  },
  openai: {
    inputPerMillionTokens: Number(process.env.OPENAI_INPUT_COST_PER_MILLION || 0),
    outputPerMillionTokens: Number(process.env.OPENAI_OUTPUT_COST_PER_MILLION || 0),
  },
}

const MAX_RECORDS = 5000
const dataPath = path.resolve(process.env.AI_COST_DATA_PATH || '.data/ai-usage.json')
const redisKey = 'achados-em-1-min:ai-usage'

async function loadRecords() {
  try {
    if (hasRedis()) {
      const remote = await redisGet(redisKey)
      if (remote) {
        const value = JSON.parse(remote)
        return Array.isArray(value) ? value.slice(-MAX_RECORDS) : []
      }
      try {
        const local = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
        const records = Array.isArray(local) ? local.slice(-MAX_RECORDS) : []
        if (records.length) await redisSet(redisKey, JSON.stringify(records)).catch(() => {})
        return records
      } catch { return [] }
    }
    const value = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
    return Array.isArray(value) ? value.slice(-MAX_RECORDS) : []
  } catch {
    return []
  }
}

const records = await loadRecords()

function persist() {
  const payload = JSON.stringify(records)
  try {
    if (hasRedis()) {
      redisSet(redisKey, payload).catch(() => {})
      return
    }
    fs.mkdirSync(path.dirname(dataPath), { recursive: true })
    const tempPath = `${dataPath}.tmp`
    fs.writeFileSync(tempPath, payload, 'utf8')
    fs.renameSync(tempPath, dataPath)
  } catch {
    // Telemetry must never break an AI request.
  }
}

function tokenValue(usage = {}) {
  const inputTokens = Number(usage.inputTokens ?? usage.promptTokens ?? 0)
  const outputTokens = Number(usage.outputTokens ?? usage.completionTokens ?? 0)
  const totalTokens = Number(usage.totalTokens ?? inputTokens + outputTokens)
  return { inputTokens, outputTokens, totalTokens }
}

export function estimateAiCost(provider, usage = {}, rates = COST_RATES) {
  const tokens = tokenValue(usage)
  const rate = rates[provider] || { inputPerMillionTokens: 0, outputPerMillionTokens: 0 }
  const cost = (tokens.inputTokens / 1_000_000) * Number(rate.inputPerMillionTokens || 0)
    + (tokens.outputTokens / 1_000_000) * Number(rate.outputPerMillionTokens || 0)
  return Number(cost.toFixed(8))
}

export function recordAiUsage({ userId = 'anonymous', task = 'default', provider = 'unknown', model = '', usage = {}, result = 'success', metadata = {} } = {}) {
  const tokens = tokenValue(usage)
  const record = {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    task,
    provider,
    model,
    ...tokens,
    estimatedCost: estimateAiCost(provider, tokens),
    result,
    metadata,
    createdAt: new Date().toISOString(),
  }
  records.push(record)
  if (records.length > MAX_RECORDS) records.splice(0, records.length - MAX_RECORDS)
  persist()
  return record
}

export function listAiUsage(filters = {}) {
  return records.filter((record) => {
    if (filters.provider && record.provider !== filters.provider) return false
    if (filters.task && record.task !== filters.task) return false
    if (filters.userId && record.userId !== filters.userId) return false
    return true
  })
}

export function summarizeAiUsage(filters = {}) {
  const items = listAiUsage(filters)
  return items.reduce((summary, item) => {
    summary.requests += 1
    summary.inputTokens += item.inputTokens
    summary.outputTokens += item.outputTokens
    summary.totalTokens += item.totalTokens || item.inputTokens + item.outputTokens
    summary.estimatedCost += item.estimatedCost
    summary.byProvider[item.provider] = (summary.byProvider[item.provider] || 0) + item.estimatedCost
    summary.byTask[item.task] = (summary.byTask[item.task] || 0) + item.estimatedCost
    return summary
  }, { requests: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, estimatedCost: 0, byProvider: {}, byTask: {} })
}

export function clearAiUsage() {
  records.length = 0
  if (hasRedis()) redisDelete(redisKey).catch(() => {})
  else { try { fs.rmSync(dataPath, { force: true }) } catch {} }
}

export { COST_RATES }
