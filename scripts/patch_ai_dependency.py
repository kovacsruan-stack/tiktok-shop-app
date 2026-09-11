from pathlib import Path
p = Path('src/AppV04.jsx')
text = p.read_text()
old = "    [analysis, contentObjective, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId],\n  )\n  const activeConcepts"
new = "    [aiPlan, analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId],\n  )\n  const activeConcepts"
if old in text:
    p.write_text(text.replace(old, new, 1))
    print('patched activePlan dependencies')
else:
    print('activePlan dependencies already patched or target changed')
