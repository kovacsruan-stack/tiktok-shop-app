import { extractCreativeDNA } from './creativeDNA.js'
import { calculatePerformanceMetrics } from './performanceMetrics.js'

function average(values) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0
}

export function buildCreativeHypotheses(contents = []) {
  const withResults = contents.map(content => ({
    content,
    dna: extractCreativeDNA(content),
    metrics: calculatePerformanceMetrics(content.results),
  })).filter(item => item.metrics.views > 0)
  const baseline = average(withResults.map(item => item.metrics.engagementRate))
  const groups = new Map()

  withResults.forEach(item => {
    const key = item.dna.format || 'Formato não informado'
    const group = groups.get(key) || []
    group.push(item.metrics.engagementRate)
    groups.set(key, group)
  })

  return [...groups.entries()]
    .map(([format, rates]) => {
      const performance = average(rates)
      return {
        id: `hypothesis-${format.toLowerCase().replaceAll(/\s+/g, '-')}`,
        format,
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

export function recommendCreative(contents = []) {
  const [best] = buildCreativeHypotheses(contents)
  return best
    ? { format: best.format, reason: `Recomendação baseada nos seus conteúdos anteriores: ${best.statement}` }
    : { format: '', reason: 'Ainda não há resultados suficientes para recomendar um padrão.' }
}
