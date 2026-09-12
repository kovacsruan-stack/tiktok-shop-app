import { beforeEach, describe, expect, it, vi } from 'vitest'
import { estimateAiCost, summarizeAiCosts } from './aiCostCatalog'
import { rankProviders, withProviderFallback } from './providerRouter'
import { saveProduction, listProductionHistory } from './productionHistory'
import { recordAudit, listAuditLog } from './auditLog'

beforeEach(() => {
  vi.stubGlobal('localStorage', {
    data: new Map(),
    getItem(key) { return this.data.get(key) || null },
    setItem(key, value) { this.data.set(key, String(value)) },
    removeItem(key) { this.data.delete(key) },
  })
})

describe('engineering suite', () => {
  it('estimates AI cost and summarizes providers', () => {
    expect(estimateAiCost({ inputTokens: 1_000_000, outputTokens: 500_000, rates: { inputPer1M: 2, outputPer1M: 4 } })).toBe(4)
    expect(summarizeAiCosts([{ provider: 'openai', cost: 1 }, { provider: 'openai', cost: 2 }, { provider: 'google', cost: .5 }])).toMatchObject({ total: 3.5, requests: 3, byProvider: { openai: 3, google: .5 } })
  })

  it('orders configured providers and falls back after failure', async () => {
    expect(rankProviders([{ id: 'google', configured: true }, { id: 'openai', configured: true }], 'google')).toEqual(['google', 'openai'])
    const calls = []
    const result = await withProviderFallback({ providers: ['openai', 'google'], execute: async provider => { calls.push(provider); if (provider === 'openai') throw new Error('temporary'); return 'ok' } })
    expect(result).toEqual({ provider: 'google', result: 'ok' })
    expect(calls).toEqual(['openai', 'google'])
  })

  it('versions productions and records sanitized audit events', () => {
    saveProduction({ id: 'p1', name: 'Teste', status: 'draft' })
    saveProduction({ id: 'p1', name: 'Teste', status: 'ready' })
    expect(listProductionHistory()[0]).toMatchObject({ id: 'p1', version: 2, status: 'ready' })
    recordAudit('provider.save', { provider: 'openai', apiKey: 'must-not-persist', token: 'must-not-persist' })
    const audit = listAuditLog()[0]
    expect(audit.metadata).toEqual({ provider: 'openai' })
    expect(JSON.stringify(audit)).not.toContain('must-not-persist')
  })
})
