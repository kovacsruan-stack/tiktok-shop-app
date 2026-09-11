from pathlib import Path
import re


def patch(path, fn):
    p = Path(path)
    text = p.read_text(encoding='utf-8')
    new = fn(text)
    if new != text:
        p.write_text(new, encoding='utf-8')
        print('patched', path)
    else:
        print('unchanged', path)


def auth_patch(text):
    text = text.replace('window.sessionStorage.getItem(STORAGE_KEY)', 'window.localStorage.getItem(STORAGE_KEY)')
    text = text.replace('window.sessionStorage.setItem(STORAGE_KEY, String(token || \'\').trim())', 'window.localStorage.setItem(STORAGE_KEY, String(token || \'\').trim())')
    text = text.replace('window.sessionStorage.removeItem(STORAGE_KEY)', 'window.localStorage.removeItem(STORAGE_KEY)')
    return text


def gate_patch(text):
    text = text.replace('O token fica apenas nesta sessão do navegador.', 'O token é salvo neste navegador e reutilizado nas próximas visitas. Se os dados do site forem limpos ou você usar outro navegador/dispositivo, será solicitado novamente.')
    return text


def discovery_patch(text):
    # Bing image search currently returned only bare URLs, while the consumer expects objects.
    old = re.search(r'function extractBingImageCandidates\(html\)\{.*?\nasync function searchImages', text, re.S)
    if old:
        replacement = '''function extractBingImageCandidates(html){
  const results=[]; const seen=new Set();
  const tiles=html.match(/<a[^>]+class=["']iusc["'][^>]*>/gi)||[];
  for(const tile of tiles){
    const raw=tile.match(/\\bm=["']([^"']+)["']/i)?.[1];
    if(!raw)continue;
    try{
      const metadata=JSON.parse(decode(raw));
      const imageUrl=decode(metadata.murl); const pageUrl=decode(metadata.purl);
      if(!imageUrl||seen.has(imageUrl)||blockedImage.test(imageUrl)||!/^https:/i.test(imageUrl))continue;
      seen.add(imageUrl); results.push({imageUrl,pageUrl,title:clean(metadata.t||metadata.title||'')});
      if(results.length>=maxImageCandidates)break;
    }catch{}
  }
  if(results.length)return results;
  const pattern=/\\"murl\\":\\"(https?:[^\\"\\\\]+)\\"/g; let match;
  while((match=pattern.exec(html))&&results.length<maxImageCandidates){
    const imageUrl=decode(match[1]);
    if(imageUrl&&!seen.has(imageUrl)&&/^https:/i.test(imageUrl)&&!blockedImage.test(imageUrl)){seen.add(imageUrl);results.push({imageUrl,pageUrl:'',title:''})}
  }
  return results;
}
async function searchImages'''
        text = text[:old.start()] + replacement + text[old.end():]

    # Enforce the selected source at the URL level. Bing RSS can return unrelated results even with a site term.
    marker = "function validForSource(url,source){try{const host=new URL(url).hostname.toLowerCase();return!source.domain||host===source.domain||host.endsWith(`.${source.domain}`)}catch{return false}}"
    replacement = """function validForSource(url,source){
  try{
    const host=new URL(url).hostname.toLowerCase();
    if(source.domain)return host===source.domain||host.endsWith(`.${source.domain}`);
    return !/(^|\\.)(shop\\.tiktok\\.com|tiktok\\.com|shopee\\.com\\.br|mercadolivre\\.com\\.br|mercadolivre\\.com)$/i.test(host);
  }catch{return false}
}"""
    text = text.replace(marker, replacement)

    # Filter RSS results by the selected source before accepting them.
    old = "const rss=rssItems.map(item=>({url:absoluteUrl(item.match(/<link>([^<]+)<\\/link>/i)?.[1]),title:clean(item.match(/<title>([\\s\\S]*?)<\\/title>/i)?.[1]),description:clean(item.match(/<description>([\\s\\S]*?)<\\/description>/i)?.[1])})).filter(item=>item.url&&item.title);"
    new = "const rss=rssItems.map(item=>({url:absoluteUrl(item.match(/<link>([^<]+)<\\/link>/i)?.[1]),title:clean(item.match(/<title>([\\s\\S]*?)<\\/title>/i)?.[1]),description:clean(item.match(/<description>([\\s\\S]*?)<\\/description>/i)?.[1])})).filter(item=>item.url&&item.title&&validForSource(item.url,source));"
    text = text.replace(old, new)

    # HTML image candidates are only a fallback for real search-result pages, not independent products.
    old = "imageCandidates.flat().forEach(item=>{if(item?.pageUrl&&!seen.has(item.pageUrl)){seen.add(item.pageUrl);candidates.push({url:item.pageUrl,title:item.title||term,description:`Imagem encontrada para ${term}`,image:item.imageUrl})}});"
    new = "imageCandidates.flat().forEach(item=>{if(item?.pageUrl&&validForSource(item.pageUrl,sourceDefinitions.web)&&!seen.has(item.pageUrl)){seen.add(item.pageUrl);candidates.push({url:item.pageUrl,title:item.title||term,description:`Imagem encontrada para ${term}`,image:item.imageUrl})}});"
    text = text.replace(old, new)

    return text


def client_patch(text):
    old = "const payload=await response.json().catch(()=>({}));\n  if(!response.ok||payload.ok===false){\n    throw new Error(payload.error?.message||'Não foi possível pesquisar produtos.');\n  }\n\n  return { ok: true, ...payload }"
    new = "const raw=await response.text();\n  let payload={};\n  try{ payload=raw?JSON.parse(raw):{} }catch{\n    const snippet=raw.replace(/\\s+/g,' ').slice(0,220);\n    throw new Error(`Resposta inválida do servidor de busca: ${snippet||'sem conteúdo'}`);\n  }\n  if(!response.ok||payload.ok===false){\n    throw new Error(payload.error?.message||`Não foi possível pesquisar produtos (HTTP ${response.status}).`);\n  }\n\n  return { ok: true, ...payload }"
    return text.replace(old, new)


def css_patch(text):
    addition = '''\n\n/* Discovery polish: compact results and predictable image areas */\n.discovery-results { margin-top: 22px; }\n.discovery-results .product-manager-list-header { margin-bottom: 12px; }\n.discovery-result-card { min-height: 220px; align-items: stretch; }\n.discovery-result-image { width: 230px; min-height: 220px; background: #0b1511; border-radius: 14px; overflow: hidden; position: relative; }\n.discovery-result-image img { width: 100%; height: 100%; object-fit: contain; display: block; }\n.discovery-result-image > svg { display: block; margin: 80px auto; opacity: .45; }\n.discovery-result-body { min-width: 0; padding: 6px 0; }\n.discovery-result-body h3 { margin: 8px 0; line-height: 1.2; }\n.discovery-result-body p { max-width: 820px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }\n@media (max-width: 760px) { .discovery-result-card { grid-template-columns: 1fr; } .discovery-result-image { width: 100%; min-height: 220px; } }\n'''
    return text if '/* Discovery polish: compact results' in text else text + addition


patch('src/services/apiAuth.js', auth_patch)
patch('src/components/AppAccessGate.jsx', gate_patch)
patch('server/publicDiscoveryFast.js', discovery_patch)
patch('src/services/productDiscovery.js', client_patch)
patch('src/product-radar-ai.css', css_patch)
patch('src/ui-polish.css', css_patch)
