export function recordAiOutcome({ task = 'default', provider = 'unknown', input = {}, output = {}, outcome = {}, metadata = {} } = {}) {
  return { id: `learning-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date().toISOString(), task, provider, input, output, outcome, metadata }
}

export function summarizeAiOutcomes(records = []) {
  const groups = new Map()
  for (const record of records) {
    const key = `${record.task}:${record.provider}`
    const group = groups.get(key) || { task: record.task, provider: record.provider, count: 0, success: 0 }
    group.count += 1
    if (record.outcome?.success === true) group.success += 1
    groups.set(key, group)
  }
  return [...groups.values()].map(group => ({ ...group, successRate: group.count ? group.success / group.count : 0 })).sort((a, b) => b.successRate - a.successRate)
}
