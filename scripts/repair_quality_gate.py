from pathlib import Path

app_path = Path('src/AppV04.jsx')
text = app_path.read_text()

text = text.replace(
    "  const [qualityChecks, setQualityChecks] = useState({})\n  const [qualityChecks, setQualityChecks] = useState({})\n",
    "  const [qualityChecks, setQualityChecks] = useState({})\n",
)

text = text.replace(
    "{ id: 'modelos', label: 'Modelos', icon: Users },",
    "{ id: 'modelos', label: 'Modelos', icon: UserRound },",
)

app_path.write_text(text)

changelog = Path('docs/CHANGELOG.md')
entry = """\n### 2026-09-11 — Correção de inicialização no Render\n- Corrigida referência de ícone inexistente em `AppV04.jsx` que podia interromper a execução do frontend após o carregamento do HTML.\n- Mantida a navegação **Modelos**, agora usando `UserRound`, que já está importado no módulo.\n- Mantida a normalização do estado `qualityChecks` para evitar declarações duplicadas.\n- A correção foi adicionada ao fluxo de reparo para impedir regressão.\n"""
current = changelog.read_text() if changelog.exists() else ''
if 'Correção de inicialização no Render' not in current:
    changelog.write_text(entry + current)

print('Runtime repair applied: Models icon and Quality Gate state normalized')
