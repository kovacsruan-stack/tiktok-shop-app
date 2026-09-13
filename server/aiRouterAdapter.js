import { getProviderSecret } from './providerSecrets.js'
import { runWithAiFallback } from './aiRouter.js'
import { analyzeProductIntelligence, buildAiCreativePlan, selectBestModel, evaluateVisualQuality, generateContentCopy, buildVideoScript, analyzePerformance, runCopilot, runKnowledgeSearch } from './aiBrain.js'

export async function runRoutedAi({ task, complexity = 'medium', userId = 'anonymous', body = {} }) {
  const [geminiKey, openaiKey] = await Promise.all([getProviderSecret('google'), getProviderSecret('openai')])
  const availableProviders = { gemini: Boolean(geminiKey), openai: Boolean(openaiKey) }
  const runners = {
    gemini: async () => {
      if (task === 'productResearch') return analyzeProductIntelligence({ apiKey: openaiKey || '', product: body.product || {}, query: body.query || '' })
      throw Object.assign(new Error('Fluxo Gemini ainda não possui implementação específica para esta tarefa.'), { code: 'GEMINI_TASK_UNSUPPORTED' })
    },
    openai: async () => {
      if (task === 'productResearch') return analyzeProductIntelligence({ apiKey: openaiKey || '', product: body.product || {}, query: body.query || '' })
      if (task === 'creative') return buildAiCreativePlan({ apiKey: openaiKey || '', product: body.product || {}, model: body.model || {}, objective: body.objective || 'Vender', localPlan: body.localPlan || {} })
      if (task === 'quality') return evaluateVisualQuality({ apiKey: openaiKey || '', image: body.image || '', product: body.product || {}, model: body.model || {}, plan: body.plan || {} })
      if (task === 'copilot') return runCopilot({ apiKey: openaiKey || '', message: body.message || '', context: body.context || {}, knowledge: body.knowledge || null })
      if (task === 'knowledge') return runKnowledgeSearch({ apiKey: openaiKey || '', query: body.query || '', context: body.context || {} })
      if (task === 'model') return selectBestModel({ apiKey: openaiKey || '', product: body.product || {}, models: Array.isArray(body.models) ? body.models : [], objective: body.objective || 'Vender' })
      if (task === 'copy') return generateContentCopy({ apiKey: openaiKey || '', product: body.product || {}, plan: body.plan || {}, performance: body.performance || null })
      if (task === 'videoScript') return buildVideoScript({ apiKey: openaiKey || '', product: body.product || {}, plan: body.plan || {}, copy: body.copy || null })
      if (task === 'performance') return analyzePerformance({ apiKey: openaiKey || '', results: body.results || [], contents: body.contents || [] })
      throw Object.assign(new Error(`Tarefa de IA não suportada: ${task}`), { code: 'AI_TASK_UNSUPPORTED' })
    },
  }
  return runWithAiFallback({ task, complexity, availableProviders, runners, userId })
}
