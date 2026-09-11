from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def replace_once(path, old, new):
    p = ROOT / path
    text = p.read_text(encoding='utf-8')
    if old not in text:
        return False
    p.write_text(text.replace(old, new, 1), encoding='utf-8')
    return True


def replace_all(path, old, new):
    p = ROOT / path
    text = p.read_text(encoding='utf-8')
    count = text.count(old)
    if count:
        p.write_text(text.replace(old, new), encoding='utf-8')
    return count

replace_once(
    'src/AppV04.jsx',
    "const modelsStorageKey = 'achados-em-1-min:models'\n",
    "const modelsStorageKey = 'achados-em-1-min:models'\nconst scoreItems = [\n  ['Trend', 'trend'],\n  ['Commercial', 'commercialPotential'],\n  ['AI Video', 'aiVideoFeasibility'],\n]\n",
)
replace_once('src/AppV04.jsx', "  generatedImages,\n  strategyApproved,\n", "  generatedImages,\n  qualityChecks,\n  strategyApproved,\n")
replace_once('src/AppV04.jsx', "generatedImages={generatedImages} strategyApproved={strategyApproved}", "generatedImages={generatedImages} qualityChecks={qualityChecks} strategyApproved={strategyApproved}")
replace_all('src/AppV04.jsx', "      audioMode,\n      audioMode,", "      audioMode,")

replace_once(
    'src/services/providerAdapters.js',
    "export const videoProviderModes = {\n  mock: 'mock',\n  api: 'api',\n}\n",
    "export const videoProviderModes = {\n  mock: 'mock',\n  api: 'api',\n}\n\nexport const audioProviderAdapters = {\n  default: {\n    id: 'native-video-audio',\n    providerId: DEFAULT_VIDEO_PROVIDER,\n    capability: providerCapabilities.audio,\n    name: 'Native Video Audio',\n    model: DEFAULT_VIDEO_MODEL,\n    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,\n    transport: 'server-managed',\n    runtimeStatus: 'provider-managed',\n  },\n}\n",
)
replace_once('server/creativePlan.js', "export async function generateCreativePlan({ product, model, objective, audioMode = 'auto', localPlan, apiKey, textModel }) {", "export async function generateCreativePlan({ product, model, objective, localPlan, apiKey, textModel }) {")
replace_once('server/aiBrain.js', "  let payload = null\n  try { payload = raw ? JSON.parse(raw) : null } catch { payload = null }", "  const payload = (() => { try { return raw ? JSON.parse(raw) : null } catch { return null } })()")
replace_once('server/aiBrain.js', "  let payload = null\n  try { payload = raw ? JSON.parse(raw) : null } catch { payload = null }", "  const payload = (() => { try { return raw ? JSON.parse(raw) : null } catch { return null } })()")
replace_once('server/mediaHandlers.js', "  let directError = null", "  let directError")

p = ROOT / 'src/components/VisualConceptsPanel.jsx'
text = p.read_text(encoding='utf-8')
text, removed = re.subn(r"\n  const reset = \(\) => \{.*?\n  \}\n\n  const handleGenerate", "\n\n  const handleGenerate", text, count=1, flags=re.S)
if removed == 0:
    raise SystemExit('Expected unused reset function was not found.')
p.write_text(text, encoding='utf-8')

print('Recovery edits applied.')
