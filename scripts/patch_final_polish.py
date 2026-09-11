from pathlib import Path


def replace_once(text, old, new):
    if old not in text:
        raise SystemExit(f'Expected block not found: {old[:90]}')
    return text.replace(old, new, 1)

# 1) Access gate: never surface an invalid-token error before the user submits.
gate = Path('src/components/AppAccessGate.jsx')
text = gate.read_text()
text = replace_once(
    text,
    "  const [error, setError] = useState('')\n",
    "  const [error, setError] = useState('')\n  const [submitted, setSubmitted] = useState(false)\n",
)
text = replace_once(
    text,
    "  const verify = useCallback(async candidate => {\n    setChecking(true)\n    setError('')\n",
    "  const verify = useCallback(async candidate => {\n    setSubmitted(true)\n    setChecking(true)\n    setError('')\n",
)
text = replace_once(
    text,
    "    const timer = window.setTimeout(() => verify(initialTokenRef.current), 0)\n",
    "    const timer = window.setTimeout(() => verify(initialTokenRef.current), 0)\n",
)
# If an old token is auto-checked and fails, keep the error hidden until the user submits again.
text = replace_once(
    text,
    "      setError(err.message || 'Não foi possível validar o acesso.')\n",
    "      if (submitted) setError(err.message || 'Não foi possível validar o acesso.')\n",
)
text = replace_once(
    text,
    "  }, [])\n\n  useEffect(() => {",
    "  }, [submitted])\n\n  useEffect(() => {",
)
# Auto-validation must not mark the form as user-submitted.
text = text.replace(
    "    setSubmitted(true)\n    setChecking(true)",
    "    setChecking(true)",
    1,
)
# The explicit submit paths mark the attempt before verification.
text = replace_once(
    text,
    "onKeyDown={event => { if (event.key === 'Enter' && token.trim()) verify(token.trim()) }}",
    "onKeyDown={event => { if (event.key === 'Enter' && token.trim()) { setSubmitted(true); verify(token.trim()) } }}",
)
text = replace_once(
    text,
    "onClick={() => verify(token.trim())}",
    "onClick={() => { setSubmitted(true); verify(token.trim()) }}",
)
gate.write_text(text)

# 2) Product cards: larger, consistent, premium image treatment.
css = Path('src/styles.css')
css_text = css.read_text()
polish = r'''

/* Final visual polish */
.page-header { position: relative; }
.page-header::after { content: 'Achados em 1 Min'; position: absolute; right: 0; top: 0; color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .06em; opacity: .9; }
.home-action-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 34px; }
.home-action-card { min-height: 148px; padding: 20px; display: grid; align-content: center; justify-items: start; gap: 7px; text-align: left; border: 1px solid var(--line); border-radius: 14px; background: linear-gradient(135deg, #102019, #0c1612); color: var(--text); transition: transform .2s ease, border-color .2s ease, background .2s ease; }
.home-action-card:hover { transform: translateY(-2px); border-color: #3b5c49; background: linear-gradient(135deg, #14251d, #0d1813); }
.home-action-card svg { width: 25px; height: 25px; color: var(--accent); margin-bottom: 7px; }
.home-action-card strong { font-size: 17px; }
.home-action-card span { color: var(--muted); font-size: 12px; line-height: 1.45; max-width: 520px; }
.product-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.product-card-main { display: block; width: 100%; padding: 0; background: transparent; color: inherit; text-align: left; }
.product-thumb { height: 250px; padding: 14px; overflow: hidden; background: #f3f4f2; border-bottom: 1px solid var(--line); }
.product-thumb img { width: 100%; height: 100%; object-fit: contain; object-position: center; display: block; transition: transform .25s ease; }
.product-card:hover .product-thumb img { transform: scale(1.035); }
.product-card-body { min-height: 300px; background: var(--panel); }
.product-card-body h3 { color: var(--text); line-height: 1.25; }
.product-card-body p { color: #9aaba3; }
.product-favorite-button { z-index: 3; }

@media (max-width: 900px) {
  .home-action-grid { grid-template-columns: 1fr; }
  .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .page-header::after { display: none; }
}
@media (max-width: 620px) {
  .product-grid { grid-template-columns: 1fr; }
  .product-thumb { height: 230px; }
}
'''
if '/* Final visual polish */' not in css_text:
    css.write_text(css_text + polish)

# 3) Dashboard: explicit product/app identity in the top area.
app = Path('src/AppV04.jsx')
app_text = app.read_text()
app_text = replace_once(
    app_text,
    "        <span className=\"eyebrow\">ACHADOS EM 1 MIN</span>\n        <h1>O que você quer fazer hoje?</h1>",
    "        <span className=\"eyebrow\">ACHADOS EM 1 MIN</span>\n        <div className=\"home-brand-line\"><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div>\n        <h1>O que você quer fazer hoje?</h1>",
)
app_text = replace_once(
    app_text,
    "      <header className=\"page-header\"><div><span className=\"eyebrow\">CRIAR CONTEÚDO</span><h1>{product.name}</h1><p>A IA pensa, recomenda e produz. Você aprova o que importa.</p></div><span className=\"mock-badge\">PRODUTO • {product.sourceLabel}</span></header>",
    "      <header className=\"page-header creation-page-header\"><div><span className=\"eyebrow\">ACHADOS EM 1 MIN • CRIAR CONTEÚDO</span><div className=\"creation-product-name\">{product.name}</div><p>A IA pensa, recomenda e produz. Você aprova o que importa.</p></div><span className=\"mock-badge\">PRODUTO • {product.sourceLabel}</span></header>",
)
app.write_text(app_text)

css = Path('src/styles.css')
css_text = css.read_text()
css_text += r'''
.home-brand-line { display: flex; align-items: baseline; gap: 8px; margin: -1px 0 9px; }
.home-brand-line strong { font-size: 14px; }
.home-brand-line span { color: var(--muted); font-size: 11px; }
.creation-page-header { position: sticky; top: 0; z-index: 10; padding: 14px 0 16px; margin-bottom: 18px; background: linear-gradient(var(--bg) 78%, transparent); backdrop-filter: blur(7px); }
.creation-product-name { font-size: clamp(24px, 3vw, 34px); line-height: 1.08; font-weight: 900; letter-spacing: -.035em; max-width: 900px; }
.creation-page-header::after { content: 'Achados em 1 Min'; }
'''
css.write_text(css_text)

print('Final UI polish applied.')
