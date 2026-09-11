from pathlib import Path

path = Path(__file__).resolve().parents[1] / 'src' / 'AppV04.jsx'
text = path.read_text()

if "./components/CostCenter" not in text:
    text = text.replace("import AiCopilot from './components/AiCopilot'\n", "import AiCopilot from './components/AiCopilot'\nimport CostCenter from './components/CostCenter'\n")

# Keep only screens that make sense to a non-technical user. Model management stays internal.
start = text.find('const navItems = [')
end = text.find(']\n', start)
if start >= 0 and end >= 0:
    nav_block = "const navItems = [\n  { id: 'inicio', label: 'Início', icon: Home },\n  { id: 'radar', label: 'Produtos', icon: Package },\n  { id: 'conteudos', label: 'Meus conteúdos', icon: Package },\n  { id: 'resultados', label: 'Resultados', icon: BarChart3 },\n  { id: 'ia', label: 'IA e custos', icon: Sparkles },\n  { id: 'configuracoes', label: 'Configurações', icon: Settings },\n]"
    text = text[:start] + nav_block + text[end + 2:]

needle = "    ia: <div className=\"page\"><header className=\"page-header\"><div><span className=\"eyebrow\">INTELIGÊNCIA CENTRAL</span><h1>Copiloto do Achados em 1 Min</h1><p>Use a IA para decidir produto, estratégia, criação, copy e próximos testes.</p></div></header><AiCopilot context={{ product: selectedProduct, model: selectedModel, objective: contentObjective, plan: activePlan, products: productsList.slice(0, 20), contents: savedContents.slice(0, 20) }} /></div>,\n"
replacement = needle + "    custos: <CostCenter />,\n"
if "    custos: <CostCenter" not in text:
    if needle not in text:
        raise SystemExit('Copilot page entry not found')
    text = text.replace(needle, replacement)

# The nav id is 'ia', so make it open the cost + AI hub. The hub includes the Copilot without exposing technical details.
old = "ia: <div className=\"page\"><header className=\"page-header\"><div><span className=\"eyebrow\">INTELIGÊNCIA CENTRAL</span><h1>Copiloto do Achados em 1 Min</h1><p>Use a IA para decidir produto, estratégia, criação, copy e próximos testes.</p></div></header><AiCopilot context={{ product: selectedProduct, model: selectedModel, objective: contentObjective, plan: activePlan, products: productsList.slice(0, 20), contents: savedContents.slice(0, 20) }} /></div>"
new = "ia: <div className=\"page\"><header className=\"page-header\"><div><span className=\"eyebrow\">IA E CUSTOS</span><h1>Deixe a IA decidir com você</h1><p>Pesquise, planeje, crie e acompanhe os gastos em um só lugar.</p></div></header><AiCopilot context={{ product: selectedProduct, model: selectedModel, objective: contentObjective, plan: activePlan, products: productsList.slice(0, 20), contents: savedContents.slice(0, 20) }} /><CostCenter /></div>"
if old in text:
    text = text.replace(old, new)

# Remove any visible navigation link to the internal model library while keeping the component available internally.
text = text.replace("  { id: 'modelos', label: 'Modelos', icon: Users },\n", '')

path.write_text(text)
print('Simplified navigation patch applied')
