import { getProviderSecret } from './providerSecrets.js'
import { analyzeProductWithGemini, generateContentWithGemini } from './geminiProvider.js'
import { runWithAiFallback } from './aiRouter.js'
import { analyzeProductIntelligence, buildAiCreativePlan, selectBestModel, evaluateVisualQuality, generateContentCopy, buildVideoScript, analyzePerformance, runCopilot, runKnowledgeSearch } from './aiBrain.js'
import { consumeAiCredits, refundAiCredits } from './aiCredits.js'

const GEMINI_TASKS = new Set(['productResearch', 'creative'])

export function getAdapterProviderAvailability(task, { geminiKey = '', openaiKey = '' } = {}) {
  return {
    gemini: Boolean(geminiKey && GEMINI_TASKS.has(task)),
    openai: Boolean(openaiKey),
  }
}

export async function runRoutedAi({ task, complexity = 'medium', userId = 'anonymous', body = {} }) {
  const credit = consumeAiCredits(userId, task)
  try {
    const [geminiKey, openaiKey] = await Promise.all([getProviderSecret('google'), getProviderSecret('openai')])
    const availableProviders = getAdapterProviderAvailability(task, { geminiKey, openaiKey })
    const runners = {
      gemini: async () => {
        if (task === 'productResearch') return analyzeProductWithGemini({ apiKey: geminiKey, product: body.product || {}, query: body.query || '' })
        if (task === 'creative') return generateContentWithGemini({ apiKey: geminiKey, product: body.product || {}, plan: body.localPlan || body.plan || {}, performance: body.performance || null })
        throw Object.assign(new Error(`Gemini não suporta a tarefa: ${task}`), { code: 'GEMINI_TASK_UNSUPPORTED' })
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
    return await runWithAiFallback({ task, complexity, availableProviders, runners, userId: credit.userId })
  } catch (error) {
    refundAiCredits(credit.userId, task)
    throw error
  }
}
