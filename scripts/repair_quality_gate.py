from pathlib import Path

path = Path('src/AppV04.jsx')
text = path.read_text()
text = text.replace(
    "  const [qualityChecks, setQualityChecks] = useState({})\n  const [qualityChecks, setQualityChecks] = useState({})\n",
    "  const [qualityChecks, setQualityChecks] = useState({})\n",
)
path.write_text(text)
print('Quality Gate state normalized')
