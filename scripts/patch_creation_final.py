from pathlib import Path
import re

# 1) Remove duplicated AI creative-plan effects. The duplicated effect was causing
# repeated OpenAI calls and stale strategy state when switching creation modes.
p = Path('src/AppV04.jsx')
text = p.read_text()
effect_pattern = re.compile(
    r"\n  useEffect\(\(\) => \{\n    let cancelled = false\n\n    async function loadAiPlan\(\) \{.*?\n  \}, \[analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId\]\)\n",
    re.S,
)
matches = list(effect_pattern.finditer(text))
if len(matches) > 1:
    first = matches[0]
    replacement = first.group(0)
    rebuilt = text[:first.start()] + replacement + text[first.end():]
    rebuilt = effect_pattern.sub('', rebuilt, count=len(matches) - 1)
    text = rebuilt

# 2) Make creation-mode changes explicit: clear the previous AI plan, reset the
# media approval state, and force automatic mode to let the AI choose the format.
if 'const handleCreationModeChange = modeId =>' not in text:
    marker = '  const resetMediaProgress = () => {'
    handler = """  const handleCreationModeChange = modeId => {\n    setCreationMode(modeId)\n    setAiPlan(null)\n    setAiPlanStatus(modeId === 'automatic' ? 'loading' : 'idle')\n    setAiPlanError('')\n    setStrategyApproved(false)\n    resetMediaProgress()\n    if (modeId === 'automatic') setSelectedFormat('')\n  }\n\n  const handleObjectiveChange = objective => {\n    setContentObjective(objective)\n    setAiPlan(null)\n    setAiPlanStatus(creationMode === 'automatic' ? 'loading' : 'idle')\n    setAiPlanError('')\n    setStrategyApproved(false)\n    resetMediaProgress()\n  }\n\n"""
    if marker not in text:
        raise SystemExit('resetMediaProgress marker missing')
    text = text.replace(marker, handler + marker, 1)

text = text.replace(
    "onClick={() => setCreationMode(mode.id)}",
    "onClick={() => handleCreationModeChange(mode.id)}",
    1,
)
text = text.replace(
    "onClick={() => setContentObjective(item)}",
    "onClick={() => handleObjectiveChange(item)}",
    1,
)
p.write_text(text)

# 3) Add an explicit return-to-strategy action in the visual concepts step.
p = Path('src/components/VisualConceptsPanel.jsx')
text = p.read_text()
text = text.replace(
    "import { Check, Copy, Download, Eye, LoaderCircle, Sparkles, X } from 'lucide-react'",
    "import { Check, ChevronLeft, Copy, Download, Eye, LoaderCircle, Sparkles, X } from 'lucide-react'",
    1,
)
text = text.replace(
    "  getImageProviderMode,\n",
    "",
    1,
)
text = text.replace(
    '<button className="secondary" onClick={reset} type="button"><ChevronLeft size={15} /> Voltar para estratégia</button>',
    '<button className="secondary" onClick={onResetStrategy} type="button"><ChevronLeft size={15} /> Voltar para estratégia</button>',
    1,
)
text = text.replace(
    '<button className="secondary" onClick={onResetStrategy} type="button"><ChevronLeft size={15} /> Voltar para estratégia</button><button className="secondary" onClick={reset} type="button"><Sparkles size={15} /> Nova estratégia</button>',
    '<button className="secondary" onClick={onResetStrategy} type="button"><ChevronLeft size={15} /> Voltar para estratégia</button><button className="secondary" onClick={reset} type="button"><Sparkles size={15} /> Nova estratégia</button>',
    1,
)
p.write_text(text)

# 4) Use the configured GPT-Image-2 model for reference-image generation.
p = Path('server/mediaHandlers.js')
text = p.read_text().replace(
    "env.OPENAI_REFERENCE_IMAGE_MODEL || 'gpt-image-2.5-sunburst'",
    "env.OPENAI_REFERENCE_IMAGE_MODEL || env.OPENAI_IMAGE_MODEL || 'gpt-image-2'",
    1,
)
p.write_text(text)

# 5) Remove forced white image frames from product discovery cards.
p = Path('src/product-radar-ai.css')
text = p.read_text()
text = text.replace(
    '.product-radar-ai-image{height:220px;background:#fff;position:relative;',
    '.product-radar-ai-image{height:220px;background:#0b1410;position:relative;',
    1,
)
text = text.replace(
    '.product-radar-ai-image img{width:100%;height:100%;object-fit:contain;background:#fff}',
    '.product-radar-ai-image img{width:100%;height:100%;object-fit:contain;background:#0b1410}',
    1,
)
p.write_text(text)

# 6) Strengthen the responsive shell and compact dashboard cards.
p = Path('src/ui-polish.css')
text = p.read_text()
addition = r'''
/* Final creation/mobile correction. */
html,body,#root{width:100%;max-width:100%;margin:0;padding:0}
body{overflow-x:hidden}
.app-shell{width:100%;max-width:100vw;min-width:0}
.main-content{width:100%;min-width:0;max-width:100vw;overflow-x:clip}
.home-action-grid{width:100%;min-width:0;gap:14px!important}
.home-action-grid .home-action-card{width:100%!important;min-height:0!important;height:auto!important;padding:20px!important;gap:8px!important}
.home-action-grid .home-action-card>strong{margin:0!important;font-size:18px!important}
.home-action-grid .home-action-card>span{display:block!important;max-width:58ch!important}
.visual-concepts-actions{display:flex;flex-wrap:wrap;gap:8px}
.visual-concepts-actions>*{min-width:0}
@media(max-width:720px){
  .main-content{padding-inline:12px!important}
  .page{width:100%!important;max-width:100%!important;padding-inline:0!important}
  .home-action-grid{grid-template-columns:1fr!important}
  .home-action-grid .home-action-card{min-height:126px!important;padding:18px!important;border-radius:16px!important}
  .home-action-grid .home-action-card>strong{font-size:17px!important}
  .home-action-grid .home-action-card>span{font-size:12.5px!important;line-height:1.45!important}
  .visual-concepts-actions{display:grid!important;grid-template-columns:1fr!important;width:100%!important}
  .visual-concepts-actions>*{width:100%!important}
  .visual-concept-card{min-width:0!important}
  .visual-concept-body{min-width:0!important}
  .visual-concept-preview{width:100%!important;overflow:hidden!important}
  .visual-concept-preview img{width:100%!important;max-width:100%!important;height:auto!important;aspect-ratio:9/14!important;object-fit:cover!important}
}
@media(min-width:721px){.home-action-grid .home-action-card{min-height:150px!important}}
'''
if 'Final creation/mobile correction.' not in text:
    p.write_text(text.rstrip() + '\n' + addition)

print('creation final patch applied')
