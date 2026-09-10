import { extractCreativeDNA } from './creativeDNA.js'
import { calculatePerformanceMetrics } from './performanceMetrics.js'

function average(values = []) {
  const valid = values.map(Number).filter(Number.isFinite)
  return valid.length ? valid.reduce((total, value) => total + value, 0) / valid.length : 0
}

function normalizeContent(content = {}) {
  const metrics = calculatePerformanceMetrics(content.results || {})
  const dna = extractCreativeDNA(content)
  return { content, dna, metrics }
}

function groupBy(items, selector) {
  return items.reduce((groups, item) => {
    const value = String(selector(item) || 'Não informado').trim()
    const group = groups.get(value) || []
    group.push(item)
    groups.set(value, group)
    return groups
  }, new Map())
}

function performanceScore(metrics) {
  const engagement = Math.min(100, metrics.engagementRate * 10)
  const shares = Math.min(100, metrics.shareRate * 100)
  const saves = Math.min(100, metrics.saveRate * 100)
  const clicks = Math.min(100, metrics.clickRate * 100)
  const conversions = Math.min(100, metrics.conversionRate * 100)
  return Math.round(average([engagement, shares, saves, clicks, conversions]))
}

export function buildCreativeHypotheses(contents = []) {
  const withResults = contents.map(normalizeContent).filter(item => item.metrics.views > 0)
  const baseline = average(withResults.map(item => item.metrics.engagementRate))
  const groups = groupBy(withResults, item => item.dna.format)

  return [...groups.entries()]
    .map(([format, items]) => {
      const performance = average(items.map(item => item.metrics.engagementRate))
      return {
        id: `hypothesis-${format.toLowerCase().replaceAll(/\s+/g, '-')}`,
        format,
        samples: items.length,
        performance: Number(performance.toFixed(2)),
        baseline: Number(baseline.toFixed(2)),
        statement: performance > baseline
          ? `Conteúdos ${format} apresentaram desempenho acima da média neste conjunto de dados.`
          : `Conteúdos ${format} ainda não superaram a média neste conjunto de dados.`,
        disclaimer: 'Hipótese baseada nos seus dados; não indica causalidade.',
      }
    })
    .sort((first, second) => second.performance - first.performance)
}

export function getWinningPatterns(contents = [], { minSamples = 1 } = {}) {
  const withResults = contents.map(normalizeContent).filter(item => item.metrics.views > 0)
  const dimensions = {
    hook: item => item.dna.hook || item.dna.hookType,
    format: item => item.dna.format,
    style: item => item.dna.style,
    environment: item => item.dna.environment,
    audio: item => item.dna.audio,
  }
  const patterns = []

  Object.entries(dimensions).forEach(([dimension, selector]) => {
    groupBy(withResults, selector).forEach((items, value) => {
      if (items.length < minSamples) return
      const scores = items.map(item => performanceScore(item.metrics))
      patterns.push({
        dimension,
        value,
        samples: items.length,
        performance: Math.round(average(scores)),
        engagementRate: Number(average(items.map(item => item.metrics.engagementRate)).toFixed(2)),
      })
    })
  })

  return patterns.sort((a, b) => b.performance - a.performance)
}

export function getProductMemory(contents = [], productId = '') {
  const records = contents.map(normalizeContent).filter(item => item.content.productId === productId)
  const winners = records.filter(item => performanceScore(item.metrics) >= 70)
  return {
    productId,
    samples: records.length,
    winners: winners.length,
    averagePerformance: Math.round(average(records.map(item => performanceScore(item.metrics)))),
    winningPatterns: getWinningPatterns(records.map(item => item.content), { minSamples: 1 }).slice(0, 8),
  }
}

export function buildLearningRecommendations(contents = [], { productId = '' } = {}) {
  const relevant = productId ? contents.filter(content => content.productId === productId) : contents
  const patterns = getWinningPatterns(relevant, { minSamples: 1 }).slice(0, 6)

  if (!patterns.length) {
    return [{ type: 'insufficient-data', message: 'Ainda não há dados suficientes para recomendar um padrão vencedor.' }]
  }

  return patterns.map(pattern => ({
    type: 'winning-pattern',
    priority: pattern.performance >= 70 ? 'high' : 'medium',
    dimension: pattern.dimension,
    value: pattern.value,
    message: `Priorizar ${pattern.dimension} "${pattern.value}" nas próximas criações.`,
    evidence: `${pattern.samples} amostra(s), desempenho ${pattern.performance}/100 e engagement médio de ${pattern.engagementRate}%.`,
  }))
}

export function buildLearningSnapshot(contents = []) {
  const records = contents.map(normalizeContent)
  return {
    generatedAt: new Date().toISOString(),
    total: records.length,
    winners: records.filter(item => performanceScore(item.metrics) >= 70).length,
    promising: records.filter(item => performanceScore(item.metrics) >= 45 && performanceScore(item.metrics) < 70).length,
    weak: records.filter(item => performanceScore(item.metrics) < 45).length,
    patterns: getWinningPatterns(contents),
    recommendations: buildLearningRecommendations(contents),
  }
}

export function recommendCreative(contents = []) {
  const [best] = getWinningPatterns(contents, { minSamples: 1 })
  return best
    ? { format: best.dimension === 'format' ? best.value : '', reason: `Padrão com melhor desempenho observado: ${best.dimension} "${best.value}".` }
    : { format: '', reason: 'Ainda não há resultados suficientes para recomendar um padrão.' }
}
