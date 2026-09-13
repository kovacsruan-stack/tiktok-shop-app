export function runQualityGate(input, rules = {}) {
  const checks = []
  const add = (id, label, passed, detail, severity = 'error') => checks.push({ id, label, passed: Boolean(passed), detail, severity })
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '')
  const minLength = Number(rules.minLength || 1)
  const maxLength = Number(rules.maxLength || 50000)

  add('not-empty', 'Conteúdo presente', text.trim().length >= minLength, text.trim() ? 'Conteúdo recebido.' : 'Resposta vazia.')
  add('size', 'Tamanho válido', text.length <= maxLength, text.length <= maxLength ? 'Dentro do limite.' : `Excede ${maxLength} caracteres.`)

  if (rules.requiredFields && typeof input === 'object' && input !== null) {
    for (const field of rules.requiredFields) {
      const value = input[field]
      add(`required-${field}`, `Campo ${field}`, value !== undefined && value !== null && String(value).trim() !== '', `Campo ${field} ${value ? 'presente.' : 'ausente.'}`, 'warning')
    }
  }

  if (rules.confidence !== undefined) {
    const confidence = Number(input?.confidence ?? input?.score ?? 0)
    const minimum = Number(rules.confidence)
    add('confidence', 'Confiança mínima', confidence >= minimum, `Confiança ${confidence}; mínimo ${minimum}.`, 'warning')
  }

  const errors = checks.filter(check => !check.passed && check.severity === 'error')
  const warnings = checks.filter(check => !check.passed && check.severity === 'warning')
  return {
    status: errors.length ? 'rejected' : warnings.length ? 'review' : 'approved',
    score: checks.length ? Math.round((checks.filter(check => check.passed).length / checks.length) * 100) : 0,
    checks,
    errors,
    warnings,
  }
}

export function formatQualityGateResult(result) {
  if (result.status === 'approved') return 'APROVADO'
  if (result.status === 'review') return 'REVISÃO NECESSÁRIA'
  return 'REPROVADO'
}
