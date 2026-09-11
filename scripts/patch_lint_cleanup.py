from pathlib import Path
import re


def patch_generic_import():
    path = Path('server/genericProductImport.js')
    text = path.read_text()
    old = "catch{}}return products}"
    new = "catch { return }})return products}"
    if old in text:
        text = text.replace(old, new, 1)
        path.write_text(text)
        print('fixed empty catch in genericProductImport.js')
    else:
        print('genericProductImport.js already normalized or target not found')


def patch_app_effects():
    path = Path('src/AppV04.jsx')
    text = path.read_text()
    pattern = re.compile(
        r"  useEffect\(\(\) => \{\n"
        r"    let cancelled = false\n"
        r"    if \(creationMode !== 'automatic' \|\| !selectedProduct \|\| !analysis\) \{ setAiPlan\(null\); setAiPlanStatus\('idle'\); setAiPlanError\(''\); return undefined \}\n"
        r"    const localPlan = buildCreativePlan\(selectedProduct, resolvedFormatId \|\| 'uso-real', selectedModel, \{ objective: contentObjective, analysis, strategyId: selectedStrategyId \}\)\n"
        r"    setAiPlanStatus\('loading'\); setAiPlanError\(''\)\n"
        r"    fetch\('/api/creative/plan'.*?\n"
        r"    return \(\) => \{ cancelled = true \}\n"
        r"  \}, \[analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId\]\)\n",
        re.S,
    )
    replacement = """  useEffect(() => {\n    let cancelled = false\n\n    async function loadAiPlan() {\n      if (creationMode !== 'automatic' || !selectedProduct || !analysis) {\n        setAiPlan(null)\n        setAiPlanStatus('idle')\n        setAiPlanError('')\n        return\n      }\n\n      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })\n      setAiPlanStatus('loading')\n      setAiPlanError('')\n\n      try {\n        const response = await fetch('/api/creative/plan', {\n          method: 'POST',\n          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },\n          body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),\n        })\n        const payload = await response.json().catch(() => ({}))\n        if (!response.ok || !payload?.ok) {\n          throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')\n        }\n        if (!cancelled) {\n          setAiPlan(payload.plan)\n          setAiPlanStatus('ready')\n        }\n      } catch (error) {\n        if (!cancelled) {\n          setAiPlan(null)\n          setAiPlanStatus('error')\n          setAiPlanError(error.message || 'OpenAI indisponível.')\n        }\n      }\n    }\n\n    loadAiPlan()\n    return () => { cancelled = true }\n  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])\n"""
    matches = list(pattern.finditer(text))
    if not matches:
        print('AppV04.jsx AI plan effect target not found')
        return
    text = pattern.sub(replacement, text)
    path.write_text(text)
    print(f'collapsed {len(matches)} duplicated AI plan effects into one')


patch_generic_import()
patch_app_effects()
