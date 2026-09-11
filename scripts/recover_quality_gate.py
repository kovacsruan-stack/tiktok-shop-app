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

# AppV04: restore the missing score definition used by ProductCard.
replace_once(
    'src/AppV04.jsx',
    "const modelsStorageKey = 'achados-em-1-min:models'\n",
    "const modelsStorageKey = 'achados-em-1-min:models'\nconst scoreItems = [\n  ['Trend', 'trend'],\n  ['Commercial', 'commercialPotential'],\n  ['AI Video', 'aiVideoFeasibility'],\n]\n",
)

# AppV04: Campaigns renders qualityChecks but did not receive the prop.
replace_once(
    'src/AppV04.jsx',
    "  generatedImages,\n  strategyApproved,\n",
    "  generatedImages,\n  qualityChecks,\n  strategyApproved,\n",
)
replace_once(
    'src/AppV04.jsx',
    "generatedImages={generatedImages} strategyApproved={strategyApproved}",
    "generatedImages={generatedImages} qualityChecks={qualityChecks} strategyApproved={strategyApproved}",
)

# Remove accidental duplicate audioMode object properties introduced by repeated patches.
replace_all('src/AppV04.jsx', "      audioMode,\n      audioMode,", "      audioMode,")

# providerAdapters: define the adapter referenced by getAudioProviderAdapter().
replace_once(
    'src/services/providerAdapters.js',
    "export const videoProviderModes = {\n  mock: 'mock',\n  api: 'api',\n}\n",
    "export const videoProviderModes = {\n  mock: 'mock',\n  api: 'api',\n}\n\nexport const audioProviderAdapters = {\n  default: {\n    id: 'native-video-audio',\n    providerId: DEFAULT_VIDEO_PROVIDER,\n    capability: providerCapabilities.audio,\n    name: 'Native Video Audio',\n    model: DEFAULT_VIDEO_MODEL,\n    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,\n    transport: 'server-managed',\n    runtimeStatus: 'provider-managed',\n  },\n}\n",
)

# creativePlan: audioMode was accepted but never used in this server function.
replace_once(
    'server/creativePlan.js',
    "export async function generateCreativePlan({ product, model, objective, audioMode = 'auto', localPlan, apiKey, textModel }) {",
    "export async function generateCreativePlan({ product, model, objective, localPlan, apiKey, textModel }) {",
)

# mediaHandlers: remove an unused direct-error temporary if present in the current file.
p = ROOT / 'server/mediaHandlers.js'
text = p.read_text(encoding='utf-8')
text = re.sub(r"\n\s*const directError = [^\n]+", '', text, count=1)
p.write_text(text, encoding='utf-8')

print('Recovery edits applied.')
