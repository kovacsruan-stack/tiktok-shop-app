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

# Public discovery: RSS feeds may place <title> before <link>.
replace_once(
    'server/publicDiscovery.js',
    "const links = result.text.includes('<item>') ? [...result.text.matchAll(/<item>[\\s\\S]*?<link>([^<]+)<\\/link>[\\s\\S]*?<title>([\\s\\S]*?)<\\/title>[\\s\\S]*?<\\/item>/gi)].map(match => ({ url: urlOf(match[1]), title: clean(match[2]) })) : extractSearchLinks(result.text, result.url, source)",
    "const links = result.text.includes('<item>') ? [...result.text.matchAll(/<item>[\\s\\S]*?<\\/item>/gi)].map(match => ({ item: match[0] })).map(({ item }) => ({ url: urlOf(item.match(/<link>([^<]+)<\\/link>/i)?.[1]), title: clean(item.match(/<title>([\\s\\S]*?)<\\/title>/i)?.[1]) })) : extractSearchLinks(result.text, result.url, source)",
)

# API must reject unsupported URLs instead of treating them as successful generic imports.
replace_once(
    'api/product/import.js',
    "import { extractTikTokProduct } from '../../server/productImport.js'\n",
    "import { extractTikTokProduct } from '../../server/productImport.js'\nimport { isTikTokShopUrl } from '../../src/services/productSources/tiktokShopUrl.js'\n",
)
replace_once(
    'api/product/import.js',
    "    const result = await extractTikTokProduct(body.url)\n    return jsonResponse(result, result.ok ? 200 : 400)",
    "    if (!isTikTokShopUrl(body.url)) {\n      return jsonResponse({ ok: false, error: { code: 'UNSUPPORTED_PRODUCT_SOURCE', message: 'Este link não é de um produto TikTok Shop compatível.', provider: 'product-import', retryable: false } }, 400)\n    }\n    const result = await extractTikTokProduct(body.url)\n    return jsonResponse(result, result.ok ? 200 : 400)",
)

# Registry should return deterministic client-side validation for empty/unsupported sources.
replace_once(
    'src/services/productSources/productSourceRegistry.js',
    "  if (source) return source.importProduct(normalizedUrl)\n  if (!normalizedUrl) return createUrlProductFallback(normalizedUrl)\n\n  try {",
    "  if (source) return source.importProduct(normalizedUrl)\n  if (!normalizedUrl) return { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } }\n  if (!normalizedUrl.includes('shop.tiktok.com')) return { ok: false, error: { code: 'UNSUPPORTED_PRODUCT_SOURCE', message: 'Cole um link de produto da TikTok Shop.', provider: 'product-import', retryable: false } }\n\n  try {",
)

print('Recovery edits applied.')
