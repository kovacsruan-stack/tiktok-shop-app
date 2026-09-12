const rule = (id, label, pass, detail) => ({ id, label, pass: Boolean(pass), detail })

export function explainQualityGate({ strategy, storyboard, approvedReference, prompt, concepts = [] } = {}) {
  const checks = [
    rule('strategy', 'Estratégia definida', Boolean(strategy), strategy ? 'Objetivo e direção criativa disponíveis.' : 'Defina a estratégia antes de gerar.'),
    rule('reference', 'Referência visual aprovada', Boolean(approvedReference), approvedReference ? 'A referência passou pelo fluxo de aprovação.' : 'Aprovar uma referência visual é obrigatório.'),
    rule('prompt', 'Prompt consistente', String(prompt || '').trim().length >= 20, String(prompt || '').trim().length >= 20 ? 'O prompt contém contexto suficiente.' : 'O prompt precisa de pelo menos 20 caracteres úteis.'),
    rule('concepts', 'Conceitos disponíveis', Array.isArray(concepts) && concepts.length > 0, Array.isArray(concepts) && concepts.length > 0 ? `${concepts.length} conceito(s) disponível(is).` : 'Crie pelo menos um conceito visual.'),
    rule('storyboard', 'Storyboard preparado', Boolean(storyboard), storyboard ? 'O storyboard está pronto para produção.' : 'Prepare o storyboard antes do vídeo.'),
  ]
  const passed = checks.filter(check => check.pass).length
  const score = Math.round((passed / checks.length) * 100)
  return { approved: passed === checks.length, score, checks, failures: checks.filter(check => !check.pass).map(check => check.detail) }
}
