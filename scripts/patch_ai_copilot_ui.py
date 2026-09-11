from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'src' / 'AppV04.jsx'
text = path.read_text()

if "./components/AiCopilot" not in text:
    text = text.replace("import ProductManager from './components/ProductManager'\n", "import ProductManager from './components/ProductManager'\nimport AiCopilot from './components/AiCopilot'\n")

if "{ id: 'ia', label: 'Copiloto IA'" not in text:
    text = text.replace("  { id: 'configuracoes', label: 'Configurações', icon: Settings },\n", "  { id: 'configuracoes', label: 'Configurações', icon: Settings },\n  { id: 'ia', label: 'Copiloto IA', icon: Bot },\n")

needle = "    configuracoes: <SettingsPage workspace={workspace} providers={providers} products={productsList} modelBases={models} creationModes={creationModes} objectiveOptions={objectiveOptions} formats={formats} creationMode={creationMode} contentObjective={contentObjective} selectedFormat={selectedFormat} onChangeCreationMode={setCreationMode} onChangeObjective={setContentObjective} onChangeFormat={setSelectedFormat} onSaveProvider={saveProvider} onRemoveProvider={removeProvider} />,\n"
addition = needle + "    ia: <div className=\"page\"><header className=\"page-header\"><div><span className=\"eyebrow\">INTELIGÊNCIA CENTRAL</span><h1>Copiloto do Achados em 1 Min</h1><p>Use a IA para decidir produto, estratégia, criação, copy e próximos testes.</p></div></header><AiCopilot context={{ product: selectedProduct, model: selectedModel, objective: contentObjective, plan: activePlan, products: productsList.slice(0, 20), contents: savedContents.slice(0, 20) }} /></div>,\n"
if "    ia: <div className=\"page\"" not in text:
    if needle not in text:
        raise SystemExit('Settings content entry not found')
    text = text.replace(needle, addition)

path.write_text(text)
print('AI Copilot UI patch applied - trigger 2')
