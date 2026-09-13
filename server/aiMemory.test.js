import { describe, expect, it } from 'vitest'
import { createMemoryItem, findMemory, mergeMemory } from './aiMemory.js'

describe('aiMemory', () => {
  it('cria, mescla e encontra contexto', () => {
    const first = createMemoryItem({ type: 'product', key: 'tenis', value: 'ângulo conforto', confidence: 0.9 })
    const merged = mergeMemory([], first)
    const updated = mergeMemory(merged, { ...first, value: 'ângulo performance' })
    expect(updated).toHaveLength(1)
    expect(findMemory(updated, 'performance')[0].value).toBe('ângulo performance')
  })
})
