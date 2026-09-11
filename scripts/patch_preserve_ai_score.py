from pathlib import Path

p = Path('src/data/productDomain.js')
text = p.read_text()
old = "  normalizedProduct.opportunityScore = calculateOpportunityScore(normalizedProduct)\n  normalizedProduct.opportunity = normalizedProduct.opportunityScore.score || normalizedProduct.opportunity\n  normalizedProduct.research = normalizedProduct.opportunityScore.research\n  normalizedProduct.status = recommendationToStatus(normalizedProduct.opportunityScore.recommendation)"
new = "  normalizedProduct.opportunityScore = calculateOpportunityScore(normalizedProduct)\n  if (rawProduct.opportunityScore?.isAi) {\n    normalizedProduct.opportunityScore = rawProduct.opportunityScore\n    normalizedProduct.opportunity = rawProduct.opportunityScore.score ?? normalizedProduct.opportunity\n    normalizedProduct.research = rawProduct.opportunityScore.research || normalizedProduct.research\n  } else {\n    normalizedProduct.opportunity = normalizedProduct.opportunityScore.score || normalizedProduct.opportunity\n    normalizedProduct.research = normalizedProduct.opportunityScore.research\n  }\n  normalizedProduct.status = recommendationToStatus(normalizedProduct.opportunityScore.recommendation)"
if old not in text: raise SystemExit('AI score preservation target missing')
p.write_text(text.replace(old,new,1))
print('AI score preservation patch prepared')
