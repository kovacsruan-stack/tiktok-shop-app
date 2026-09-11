from pathlib import Path

app_path = Path('src/AppV04.jsx')
text = app_path.read_text()

text = text.replace(
    "  const [qualityChecks, setQualityChecks] = useState({})\n  const [qualityChecks, setQualityChecks] = useState({})\n",
    "  const [qualityChecks, setQualityChecks] = useState({})\n",
)

text = text.replace("{ id: 'modelos', label: 'Modelos', icon: Users },", "{ id: 'modelos', label: 'Modelos', icon: UserRound },")
text = text.replace("{ id: 'modelos', label: 'Modelos', icon: User },", "{ id: 'modelos', label: 'Modelos', icon: UserRound },")

app_path.write_text(text)

changelog = Path('docs/CHANGELOG.md')
entry = """\n### 2026-09-11 — Correção do ícone de Modelos\n- O reparo de runtime agora normaliza explicitamente qualquer referência antiga `Users` ou `User` no item **Modelos** para `UserRound`.\n- Isso evita que uma versão anterior do `AppV04.jsx` volte a causar `ReferenceError` durante a inicialização do frontend.\n- O Quality Gate continua com estado único e idempotente.\n"""
current = changelog.read_text() if changelog.exists() else ''
if 'Correção do ícone de Modelos' not in current:
    changelog.write_text(entry + current)

print('Runtime repair normalized Models icon and Quality Gate state')
