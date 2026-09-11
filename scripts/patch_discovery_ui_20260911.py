from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
product = ROOT / 'src/components/ProductManager.jsx'
css = ROOT / 'src/product-radar-ai.css'

text = product.read_text(encoding='utf-8')
old = "function ProductResult({product,onSave}){const imageConfidence=product.sourceMetadata?.imageConfidence||0;const score=product.opportunityScore?.score??product.opportunity??0;return <article className=\"discovery-result-card\"><div className=\"discovery-result-image\">{product.image?<img src={product.image} alt={product.name} loading=\"lazy\"/>:<Package size={34}/>} {product.image&&<span className={imageConfidence>=80?'discovery-image-badge verified':'discovery-image-badge'}>{imageConfidence>=80?<><Check size={12}/> Imagem da página</>:'Imagem encontrada'}</span>}</div><div className=\"discovery-result-body\"><div className=\"discovery-result-meta\"><span>{product.sourceLabel}</span><span>{product.category}</span></div><h3>{product.name}</h3>{formatPrice(product.price)&&<strong className=\"discovery-price\">{formatPrice(product.price)}</strong>}<div className=\"discovery-score-line\"><strong>{score}</strong><span>Opportunity Score</span><small>{product.opportunityScore?.recommendation||'Analisar'}</small></div><p>{product.description||'Produto encontrado em página pública e pronto para análise.'}</p><div className=\"discovery-result-actions\"><button className=\"primary\" onClick={()=>onSave(product)} type=\"button\"><Plus size={15}/> Aprovar produto</button>{product.url&&<a className=\"text-button\" href={product.url} target=\"_blank\" rel=\"noreferrer\">Ver página</a>}</div></div></article>}"
new = """function ProductResult({product,onSave}){\n  const imageConfidence=product.sourceMetadata?.imageConfidence||0\n  const score=product.opportunityScore?.score??product.opportunity??null\n  const candidates=[...new Set([product.image,...(product.images||[])].filter(Boolean))]\n  const [imageIndex,setImageIndex]=useState(0)\n  const image=candidates[imageIndex]||''\n  return <article className=\"discovery-result-card\">\n    <div className=\"discovery-result-image\">\n      {image?<img src={image} alt={product.name} loading=\"lazy\" onError={()=>setImageIndex(current=>current+1)}/>:<div className=\"discovery-no-image\"><Package size={30}/><span>Imagem indisponível</span></div>}\n      {image&&<span className={imageConfidence>=80?'discovery-image-badge verified':'discovery-image-badge'}>{imageConfidence>=80?<><Check size={12}/> Imagem real da página</>:'Imagem encontrada'}</span>}\n    </div>\n    <div className=\"discovery-result-body\">\n      <div className=\"discovery-result-meta\"><span>{product.sourceLabel||'Web'}</span><span>{product.category}</span></div>\n      <h3>{product.name}</h3>\n      {formatPrice(product.price)&&<strong className=\"discovery-price\">{formatPrice(product.price)}</strong>}\n      <div className=\"discovery-score-line\"><strong>{score===null?'—':score}</strong><span>Opportunity Score</span><small>{product.opportunityScore?.recommendation||'Analisar'}</small></div>\n      <p>{product.description||'Produto confirmado em uma página pública.'}</p>\n      <div className=\"discovery-result-actions\"><button className=\"primary\" onClick={()=>onSave(product)} type=\"button\"><Plus size={15}/> Aprovar produto</button>{product.url&&<a className=\"text-button\" href={product.url} target=\"_blank\" rel=\"noreferrer\">Ver página</a>}</div>\n    </div>\n  </article>\n}"""
if old in text:
    text = text.replace(old, new)
else:
    raise SystemExit('ProductResult marker not found')
text = text.replace('BUSCA INTELIGENTE</span><h3>Encontre produtos para criar conteúdo', 'PESQUISA COM IA</span><h3>Encontre produtos reais para criar conteúdo')
text = text.replace('Buscando produtos...', 'Pesquisando na web com IA...')
text = text.replace('Buscar oportunidades', 'Pesquisar produtos')
product.write_text(text, encoding='utf-8')

css_text = css.read_text(encoding='utf-8')
addition = r'''

/* Discovery UI: real-image fallback and compact result cards. */
.discovery-result-card{display:grid!important;grid-template-columns:240px minmax(0,1fr)!important;gap:18px!important;min-height:220px!important;align-items:stretch!important;padding:14px!important;box-sizing:border-box!important;background:#0f1b16!important;border:1px solid #294036!important;border-radius:16px!important;overflow:hidden!important}
.discovery-result-image{width:240px!important;min-height:220px!important;height:100%!important;border-radius:12px!important;background:#09120f!important;display:flex!important;align-items:center!important;justify-content:center!important;position:relative!important;overflow:hidden!important}
.discovery-result-image img{width:100%!important;height:100%!important;min-height:220px!important;object-fit:contain!important;background:#09120f!important}
.discovery-no-image{display:grid;place-items:center;gap:8px;color:#66786f;font-size:12px;text-align:center}
.discovery-no-image svg{opacity:.55}
.discovery-image-badge{position:absolute!important;left:10px!important;bottom:10px!important;display:inline-flex!important;align-items:center!important;gap:5px!important;padding:6px 9px!important;border-radius:999px!important;background:rgba(7,15,11,.9)!important;color:#b7ff35!important;border:1px solid #294036!important;font-size:11px!important;font-weight:800!important}
.discovery-result-body{min-width:0!important;display:grid!important;grid-template-rows:auto auto auto auto 1fr auto!important;gap:6px!important;padding:6px 4px!important}
.discovery-result-body h3{font-size:20px!important;line-height:1.18!important;margin:2px 0 4px!important;overflow-wrap:anywhere!important}
.discovery-result-body p{margin:2px 0!important;line-height:1.45!important;max-width:760px!important;color:#8da198!important;display:-webkit-box!important;-webkit-line-clamp:3!important;-webkit-box-orient:vertical!important;overflow:hidden!important}
.discovery-result-meta{display:flex!important;flex-wrap:wrap!important;gap:7px!important}
.discovery-result-meta span{display:inline-flex!important;padding:5px 8px!important;border-radius:999px!important;background:#17261e!important;color:#b7c8bf!important;font-size:11px!important}
.discovery-price{font-size:18px!important;color:#b7ff35!important}
.discovery-score-line{display:flex!important;align-items:center!important;gap:8px!important;flex-wrap:wrap!important}
.discovery-score-line strong{font-size:24px!important;color:#edf7f2!important}
.discovery-score-line span{font-size:12px!important;color:#84958e!important}
.discovery-score-line small{margin-left:auto!important;color:#b7ff35!important;font-weight:800!important}
.discovery-result-actions{display:flex!important;flex-wrap:wrap!important;gap:8px!important;align-items:center!important;margin-top:8px!important}
.discovery-result-actions .primary{min-height:40px!important}
@media(max-width:760px){.discovery-result-card{grid-template-columns:1fr!important}.discovery-result-image{width:100%!important;min-height:220px!important}.discovery-result-image img{min-height:220px!important}.discovery-score-line small{margin-left:0!important}}
'''
if '/* Discovery UI: real-image fallback and compact result cards. */' not in css_text:
    css.write_text(css_text + addition, encoding='utf-8')
