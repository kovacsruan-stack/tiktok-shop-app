function safeRate(value, base) {
  return base > 0 ? Number(((value / base) * 100).toFixed(2)) : 0
}

export function calculatePerformanceMetrics(results = {}) {
  const views = Math.max(0, Number(results.views) || 0)
  const likes = Math.max(0, Number(results.likes) || 0)
  const comments = Math.max(0, Number(results.comments) || 0)
  const shares = Math.max(0, Number(results.shares) || 0)
  const saves = Math.max(0, Number(results.saves) || 0)
  const clicks = Math.max(0, Number(results.clicks) || 0)
  const conversions = Math.max(0, Number(results.conversions) || 0)

  return {
    views,
    likes,
    comments,
    shares,
    saves,
    clicks,
    conversions,
    engagementRate: safeRate(likes + comments + shares + saves, views),
    shareRate: safeRate(shares, views),
    saveRate: safeRate(saves, views),
    clickRate: safeRate(clicks, views),
    conversionRate: safeRate(conversions, clicks || views),
    manuallyEntered: true,
  }
}
