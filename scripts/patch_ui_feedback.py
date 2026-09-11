from pathlib import Path


def replace_once(text, old, new):
    if old not in text:
        return text
    return text.replace(old, new, 1)


app = Path('src/AppV04.jsx')
text = app.read_text()
text = replace_once(text, "  { id: 'campanhas', label: 'Criar conteúdo', icon: Sparkles },\n", '')
text = text.replace("  Zap,\n", '', 1)
text = text.replace("{ id: 'automatic', label: 'Criar por mim',", "{ id: 'automatic', label: 'Criar com IA',", 1)

old_product_image_helper = """function resolveProductImage(product) {
  return product?.image
    || product?.images?.[0]
    || product?.sourceMetadata?.imageUrl
    || product?.sourceMetadata?.image
    || product?.sourceMetadata?.thumbnailUrl
    || product?.sourceMetadata?.thumbnail
    || ''
}

"""
text = replace_once(text, old_product_image_helper, '')

old_recommendation = """        <div className=\"panel nested-panel\">
          <span className=\"eyebrow\">NOSSA RECOMENDAÇÃO</span>
          <h3>{formats.find(item => item.id === recommendedFormat)?.name || plan.formatLabel}</h3>
          <p>{analysis.angleRecommendation}</p>
          <div className=\"selection-note\"><strong>Por que recomendamos isso?</strong><span>{plan.analysis.idealApproach}. {plan.rationale}</span></div>
          <div className=\"stacked-actions\">
            <button className=\"primary\" onClick={onApplyRecommendation} type=\"button\"><Sparkles size={16} /> Criar por mim</button>
            <button className=\"secondary\" onClick={onOpenManual} type=\"button\">Escolher outra</button>
          </div>
        </div>"""
text = replace_once(text, old_recommendation, '')
text = text.replace('<div className="campaign-layout">', '<div className="campaign-layout campaign-analysis-only">', 1)

campaign_start = text.find('function Campaigns(')
campaign_end = text.find('function Creatives(', campaign_start)
if campaign_start >= 0 and campaign_end > campaign_start:
    campaign = text[campaign_start:campaign_end]
    campaign = campaign.replace('  onApplyRecommendation,\n', '', 1)
    campaign = campaign.replace('  onOpenManual,\n', '', 1)
    campaign = campaign.replace('  onSelectProduct,\n', '', 1)
    campaign = campaign.replace('  const recommendedFormat = recommendFormat(product, contentObjective)\n', '', 1)
    text = text[:campaign_start] + campaign + text[campaign_end:]

dashboard_start = text.find('function Dashboard(')
dashboard_end = text.find('function Radar(', dashboard_start)
if dashboard_start >= 0 and dashboard_end > dashboard_start:
    dashboard = text[dashboard_start:dashboard_end]
    if '  onSelectProduct,\n' not in dashboard:
        dashboard = dashboard.replace('  onContinueDraft,\n', '  onContinueDraft,\n  onSelectProduct,\n', 1)
    text = text[:dashboard_start] + dashboard + text[dashboard_end:]

for declaration in ['  const [productsStatus, setProductsStatus]', '  const [productsError, setProductsError]']:
    if declaration in text:
        line_start = text.find(declaration)
        prefix = text[max(0, line_start - 45):line_start]
        if 'eslint-disable-next-line no-unused-vars' not in prefix:
            text = text[:line_start] + '// eslint-disable-next-line no-unused-vars\n' + text[line_start:]

# The Results page keeps the manual-results empty state actionable.
results_start = text.find('function Results(')
results_end = text.find('function conceptsLength', results_start)
if results_start >= 0 and results_end > results_start:
    results = text[results_start:results_end]
    if 'results-empty' not in results:
        marker = '</div>{selectedContent && <section className="panel results-editor">'
        empty = '</div>{!savedContents.length && <section className="panel results-empty"><div><span className="eyebrow">RESULTADOS MANUAIS</span><h2>Registre os resultados do conteúdo</h2><p>Primeiro salve um conteúdo em Meus conteúdos. Depois você poderá lançar visualizações, curtidas, comentários e conversões aqui.</p></div><button className="primary" onClick={onOpenContents} type="button">Abrir Meus conteúdos <ChevronRight size={16} /></button></section>}{selectedContent && <section className="panel results-editor">'
        results = replace_once(results, marker, empty)
        text = text[:results_start] + results + text[results_end:]

app.write_text(text)

contents = Path('src/components/ContentsLibraryPage.jsx')
contents_text = contents.read_text()
contents_text = replace_once(
    contents_text,
    '<button className="secondary" onClick={onContinueDraft} type="button">\n            <Play size={15} />\n            Continuar\n          </button>',
    '<button className="primary" onClick={onContinueDraft} type="button">\n            <Play size={15} />\n            Continuar\n          </button>',
)
contents.write_text(contents_text)

memory = Path('src/hooks/useStudioMemory.js')
memory_text = memory.read_text()
anchor = "function writeStorage(payload) {"
helper = """function sanitizeDraftSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot

  const generatedImages = Array.isArray(snapshot.generatedImages)
    ? snapshot.generatedImages.map(image => ({
        ...image,
        imageData: '',
        b64Json: null,
        url: String(image?.url || '').startsWith('data:') || String(image?.url || '').startsWith('blob:') ? '' : (image?.url || ''),
        imageUrl: String(image?.imageUrl || '').startsWith('data:') || String(image?.imageUrl || '').startsWith('blob:') ? '' : (image?.imageUrl || ''),
      }))
    : []

  return { ...snapshot, generatedImages }
}

"""
if 'function sanitizeDraftSnapshot' not in memory_text:
    memory_text = memory_text.replace(anchor, helper + anchor, 1)
memory_text = replace_once(
    memory_text,
    "  const saveDraftSnapshot = useCallback(snapshot => {\n    setDraftSnapshot(current => (\n      JSON.stringify(current) === JSON.stringify(snapshot)\n        ? current\n        : snapshot\n    ))\n  }, [])",
    """  const saveDraftSnapshot = useCallback(snapshot => {
    const safeSnapshot = sanitizeDraftSnapshot(snapshot)
    setDraftSnapshot(current => (
      JSON.stringify(current) === JSON.stringify(safeSnapshot)
        ? current
        : safeSnapshot
    ))
  }, [])""",
)
memory.write_text(memory_text)

visual = Path('src/components/VisualConceptsPanel.jsx')
visual_text = visual.read_text()
visual_text = visual_text.replace("import { useMemo, useState } from 'react'", "import { useEffect, useMemo, useRef, useState } from 'react'", 1)
visual_block = """  const objectUrlsRef = useRef(new Set())

  useEffect(() => () => {
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const materializeGeneratedImage = image => {
    if (!image?.b64Json || image.url || image.imageUrl) return image

    try {
      const binary = atob(image.b64Json)
      const bytes = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
      }
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      objectUrlsRef.current.add(objectUrl)
      return {
        ...image,
        imageData: '',
        b64Json: null,
        imageUrl: objectUrl,
        url: objectUrl,
      }
    } catch {
      return image
    }
  }
"""
while visual_text.count(visual_block) > 1:
    first = visual_text.find(visual_block)
    second = visual_text.find(visual_block, first + len(visual_block))
    visual_text = visual_text[:second] + visual_text[second + len(visual_block):]
if visual_block not in visual_text:
    visual_text = replace_once(
        visual_text,
        "  const [generationStatus, setGenerationStatus] = useState(generationStatuses.idle)\n",
        "  const [generationStatus, setGenerationStatus] = useState(generationStatuses.idle)\n" + visual_block,
    )
visual_text = replace_once(
    visual_text,
    "  const getGeneratedSource = generated => {\n    if (generated?.url) return generated.url\n    if (generated?.b64Json) return `data:image/png;base64,${generated.b64Json}`\n    return ''\n  }",
    """  const getGeneratedSource = generated => generated?.url || generated?.imageUrl || ''""",
)
visual_text = replace_once(
    visual_text,
    "      const images = await generateImages(conceptsWithVersions)\n      setGeneratedImages(current => [...current, ...images])",
    "      const images = await generateImages(conceptsWithVersions)\n      setGeneratedImages(current => [...current, ...images.map(materializeGeneratedImage)])",
)
visual_text = replace_once(
    visual_text,
    "      const [image] = await generateImages([{ ...concept, version: nextVersion }])\n      setGeneratedImages(current => [...current, image])",
    "      const [image] = await generateImages([{ ...concept, version: nextVersion }])\n      setGeneratedImages(current => [...current, materializeGeneratedImage(image)])",
)
visual_text = replace_once(
    visual_text,
    "    setGeneratedImages([])\n    setGenerationRecords([])",
    """    setGeneratedImages([])
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
    setGenerationRecords([])""",
)
visual.write_text(visual_text)

# 5) Clean the auth helper and avoid synchronous setState warnings in the access gate.
auth = Path('src/services/apiAuth.js')
auth_text = auth.read_text()
auth_text = auth_text.replace('} catch { return \'\' }', "} catch { return '' }")
auth_text = auth_text.replace('} catch {}', "} catch { return }")
auth_text = auth_text.replace('} catch {}\n\n    if (!isApi)', "} catch { isApi = false }\n\n    if (!isApi)")
auth.write_text(auth_text)

gate = Path('src/components/AppAccessGate.jsx')
gate_text = gate.read_text()
gate_text = gate_text.replace("import { useCallback, useEffect, useState } from 'react'", "import { useCallback, useEffect, useRef, useState } from 'react'", 1)
gate_text = gate_text.replace("  const [token, setToken] = useState(getAppAccessToken)\n", "  const initialTokenRef = useRef(getAppAccessToken())\n  const [token, setToken] = useState(initialTokenRef.current)\n", 1)
gate_text = replace_once(
    gate_text,
    "  useEffect(() => {\n    if (token) verify(token)\n    else setChecking(false)\n  }, [token, verify])",
    """  useEffect(() => {
    if (!initialTokenRef.current) return undefined
    const timer = window.setTimeout(() => verify(initialTokenRef.current), 0)
    return () => window.clearTimeout(timer)
  }, [verify])""",
)
gate.write_text(gate_text)

print('UI feedback patch applied.')
