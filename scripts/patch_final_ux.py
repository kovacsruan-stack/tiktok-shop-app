from pathlib import Path


def replace_once(text, old, new):
    return text.replace(old, new, 1) if old in text else text

# Access gate: a stale session token may be checked automatically, but that
# should not present an "invalid token" error before the user submits anything.
gate = Path('src/components/AppAccessGate.jsx')
text = gate.read_text()
old = """    } catch (err) {
      clearAppAccessToken()
      setAuthorized(false)
      setError(err.message || 'Não foi possível validar o acesso.')
    } finally {"""
new = """    } catch (err) {
      const isStoredToken = candidate === initialTokenRef.current
      clearAppAccessToken()
      setAuthorized(false)
      setToken(isStoredToken ? '' : candidate)
      setError(isStoredToken ? '' : (err.message || 'Não foi possível validar o acesso.'))
    } finally {"""
text = replace_once(text, old, new)
gate.write_text(text)

# Creation page: keep the selected product name visible while scrolling.
app = Path('src/AppV04.jsx')
text = app.read_text()
old_header = "<header className=\"page-header\"><div><span className=\"eyebrow\">CRIAR CONTEÚDO</span><h1>{product.name}</h1>"
new_header = "<header className=\"page-header creation-page-header\"><div><span className=\"eyebrow\">CRIAR CONTEÚDO</span><h1>{product.name}</h1>"
text = replace_once(text, old_header, new_header)
app.write_text(text)

# Product-card presentation: larger, cleaner source images with graceful fallback.
styles = Path('src/styles.css')
css = styles.read_text()
css_addition = """

/* Final visual polish */
.home-action-grid .home-action-card {
  min-height: 180px;
  padding: 22px;
  align-content: end;
  text-align: left;
}
.home-action-grid .home-action-card strong {
  display: block;
  margin-top: 16px;
  color: var(--text);
  font-size: 17px;
}
.home-action-grid .home-action-card span {
  display: block;
  margin-top: 7px;
  color: var(--muted);
  line-height: 1.45;
}
.product-thumb {
  height: 230px;
  padding: 14px;
  overflow: hidden;
  background: #eef1ee;
}
.product-thumb img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  transition: transform .25s ease;
}
.product-card:hover .product-thumb img {
  transform: scale(1.035);
}
.creation-page-header {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 10px 0 16px;
  margin-bottom: 18px;
  background: linear-gradient(var(--bg) 78%, transparent);
  backdrop-filter: blur(8px);
}
.creation-page-header h1 {
  max-width: 920px;
  overflow: hidden;
  text-overflow: ellipsis;
}
"""
if '/* Final visual polish */' not in css:
    styles.write_text(css + css_addition)

print('Final UX patch applied.')
