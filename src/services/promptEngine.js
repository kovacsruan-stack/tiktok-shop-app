import { buildVideoPrompt } from '../data/promptLibrary'

export function buildCreativeVideoPrompt({ product, creativeDNA, strategy, concept, storyboard = [], objective, duration, aspectRatio, audio, environment, framing, lighting, style }) {
  const sceneDescription = storyboard
    .map(scene => `Cena ${scene.order}: ${scene.objective}. Acao: ${scene.action}. Visual: ${scene.visual}. Camera: ${scene.camera}. Movimento: ${scene.movement}.`)
    .join(' ')

  return buildVideoPrompt({
    product,
    model: strategy?.model,
    formatId: strategy?.recommendedFormat || strategy?.formatId,
    audio,
    scenes: storyboard.length || 1,
    budget: strategy?.budget || 'balanced',
    action: strategy?.angle || strategy?.action,
    sceneDescription,
    environment: environment || storyboard[0]?.environment,
    framing: framing || storyboard[0]?.camera,
    lighting: lighting || storyboard[0]?.lighting,
    style: style || strategy?.visualDirection || creativeDNA?.visualStyles?.[0],
    duration,
    aspectRatio,
    audioMode: 'native',
    cameraMotion: storyboard.map(scene => scene.movement).filter(Boolean).join(' '),
    consistencyNotes: [
      `objetivo comercial: ${objective || 'Vender'}`,
      `problema do produto: ${creativeDNA?.productProblem || 'dor cotidiana'}`,
      `demonstracao aprovada: ${creativeDNA?.visualDemo || 'mostrar uso real'}`,
      concept?.prompt ? `preservar o conceito: ${concept.prompt}` : '',
      'preservar exatamente produto, proporcoes, materiais, cores e detalhes da imagem aprovada',
    ].filter(Boolean),
  })
}
