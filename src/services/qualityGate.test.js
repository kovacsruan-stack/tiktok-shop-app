import { describe, expect, it } from 'vitest'
import { formatQualityGateResult, runQualityGate } from './qualityGate'

describe('qualityGate', () => {
  it('approves valid content', () => {
    const result = runQualityGate('resultado válido')
    expect(result.status).toBe('approved')
    expect(result.score).toBe(100)
    expect(formatQualityGateResult(result)).toBe('APROVADO')
  })

  it('rejects empty content', () => {
    const result = runQualityGate('')
    expect(result.status).toBe('rejected')
    expect(result.errors).toHaveLength(1)
  })

  it('supports required fields and confidence review', () => {
    const result = runQualityGate({ title: 'Produto' }, { requiredFields: ['title', 'description'], confidence: 80 })
    expect(result.status).toBe('review')
    expect(result.checks.some(check => check.id === 'required-description' && !check.passed)).toBe(true)
    expect(result.checks.some(check => check.id === 'confidence' && !check.passed)).toBe(true)
  })
})
