import { normalizeProduct, productSources } from '../src/data/productDomain.js'
import { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'

const timeoutMs = 9000
const maxHtml = 2 * 1024 * 1024
const maxCandidatesPerSource = 8
const maxImageCandidates = 8

const sourceDefinitions = {
  tiktok: { label: 'TikTok Shop', domain: 'shop.tiktok.com', source: productSources.tiktokShop },
  shopee: { label: 'Shopee', domain: 'shopee.com.br', source: productSources.shopee },
  mercadoLivre: { label: 'Mercado Livre', domain: 'mercadolivre.com.br', source: productSources.web },
  web: { label: 'Web', domain: '', source: productSources.web },
}

const blockedImage = /captcha|challenge|verify|loader|sprite|avatar|logo|icon|favicon/i
const decode = value => String(value || '').replaceAll('\\/', '/').replaceAll('\\u002F', '/').replaceAll('\\u0026', '&').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").trim()
const clean = value => decode(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

function absoluteUrl(value, base = '') { try { const url = new URL(decode(value), base || undefined); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' } }
function parseNumber(value) { if (typeof value === 'number' && Number.isFinite(value)) return value; const raw = String(value ?? '').replace(/[^0-9,.-]/g, ''); if (!raw) return null; const comma = raw.lastIndexOf(','); const dot = raw.lastIndexOf('.'); const normalized = comma > dot ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, ''); const number = Number(normalized); return Number.isFinite(number) ? number : null }
function meta(html, key) { for (const tag of html.match(/<meta\b[^>]*>/gi) || []) { const keyMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i); const valueMatch = tag.match(/content=["']([^"']*)["']/i); if (keyMatch?.[1]?.toLowerCase() === key.toLowerCase() && valueMatch?.[1]) return clean(valueMatch[1]) } return '' }
function jsonLdProducts(html) { const products=[]; for (const script of html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi)||[]) { try { const raw=script.replace(/^.*?>/s,'').replace(/<\/script>.*$/is,'').trim(); const parsed=JSON.parse(raw); const entries=Array.isArray(parsed)?parsed:parsed?.['@graph']||[parsed]; for(const item of entries) if(String(item?.['@type']||'').toLowerCase().includes('product')) products.push(item) } catch {} } return products }
function goodImage(value, baseUrl) { const url=absoluteUrl(value,baseUrl); return Boolean(url&&!blockedImage.test(url)&&!url.startsWith('data:')) }
function extractImages(html,pageUrl,json) { const images=[]; const add=value=>{const url=absoluteUrl(value,pageUrl);if(!goodImage(url,pageUrl)||images.includes(url))return;images.push(url)}; const jsonImages=Array.isArray(json?.image)?json.image:[json?.image]; jsonImages.forEach(add); add(meta(html,'og:image')); add(meta(html,'twitter:image')); const attrs=html.match(/(?:src|data-src|data-original|data-lazy-src|data-image|srcset)=["'][^"']+["']/gi)||[]; for(const attr of attrs.slice(0,180)){const raw=attr.replace(/^[^=]+=["']|["']$/g,''); raw.split(',').forEach(part=>add(part.trim().split(/\s+/)[0])); if(images.length>=maxImageCandidates)break} return images.slice(0,maxImageCandidates) }
function extractPrice(html,json,offers){ const direct=offers?.price??offers?.lowPrice??json?.price; const parsedDirect=parseNumber(direct); if(parsedDirect!==null&&parsedDirect>0)return parsedDirect; const metaPrice=meta(html,'product:price:amount')||meta(html,'product:price')||meta(html,'price'); const parsedMeta=parseNumber(metaPrice); if(parsedMeta!==null&&parsedMeta>0)return parsedMeta; for(const pattern of [/R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2})?)/i,/"price"\s*:\s*["']?([0-9]+(?:[.,][0-9]{1,2})?)/i,/"salePrice"\s*:\s*["']?([0-9]+(?:[.,][0-9]{1,2})?)/i]){const value=parseNumber(html.match(pattern)?.[1]);if(value!==null&&value>0)return value} return null }
function extractProduct(html,pageUrl,source,fallback={}) { const json=jsonLdProducts(html)[0]||{}; const offers=Array.isArray(json.offers)?json.offers[0]:json.offers||{}; const images=extractImages(html,pageUrl,json); const name=clean(json.name||meta(html,'og:title')||meta(html,'twitter:title')||html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||fallback.title); const description=clean(json.description||meta(html,'og:description')||meta(html,'description')||fallback.description); const price=extractPrice(html,json,offers)??fallback.price??null; const currency=clean(offers.priceCurrency||meta(html,'product:price:currency')||'BRL')||'BRL'; const image=images[0]||fallback.image||null; if(!name&&!image)return null; return normalizeProduct({id:`${source.source}-${Buffer.from(pageUrl||fallback.url||name).toString('base64url').slice(0,40)}`,name:name||'Produto encontrado',category:clean(json.category)||fallback.category||'Não identificada',price,currency,image,images:image?[image,...images.filter(item=>item!==image)]:[],rating:parseNumber(json.aggregateRating?.ratingValue),reviewCount:parseNumber(json.aggregateRating?.reviewCount),description,url:pageUrl||fallback.url||'',source:source.source,sourceMetadata:{discoveryMethod:fallback.method||'fast-public-page',imageSource:images.length?'page':fallback.image?'search-image':'none',imageConfidence:images.length?94:fallback.image?72:0,extractedImageCount:images.length,discoveredAt:new Date().toISOString() },status:image?'Imagem encontrada':'Sem imagem'}) }
async function fetchText(url,fetchImpl){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeoutMs);try{const response=await fetchImpl(url,{redirect:'follow',signal:controller.signal,headers:{Accept:'text/html,application/xhtml+xml,application/rss+xml,text/xml','Accept-Language':'pt-BR,pt;q=0.9,en;q=0.8','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36'}});return{ok:response.ok,status:response.status,url:response.url||url,text:(await response.text()).slice(0,maxHtml)}}finally{clearTimeout(timer)}}
function validForSource(url,source){
  try{
    const host=new URL(url).hostname.toLowerCase();
    if(source.domain)return host===source.domain||host.endsWith(`.${source.domain}`);
    return !/(^|\.)(shop\.tiktok\.com|tiktok\.com|shopee\.com\.br|mercadolivre\.com\.br|mercadolivre\.com)$/i.test(host);
  }catch{return false}
}
function extractSearchLinks(html,baseUrl,source){const links=[];const seen=new Set();const anchors=html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi)||[];for(const anchor of anchors){const href=anchor.match(/href=["']([^"']+)["']/i)?.[1];const url=absoluteUrl(href,baseUrl);if(!url||seen.has(url)||/bing\.com|microsoft\.com|duckduckgo\.com/i.test(new URL(url).hostname))continue;if(!validForSource(url,source))continue;if(source.domain==='shop.tiktok.com'&&!/\/pdp\//i.test(new URL(url).pathname))continue;if(source.domain==='shopee.com.br'&&!/\/product\//i.test(new URL(url).pathname))continue;if(source.domain==='mercadolivre.com.br'&&!/(MLB-|\/p\/)/i.test(new URL(url).pathname))continue;const title=clean(anchor);if(title.length<4)continue;seen.add(url);links.push({url,title});if(links.length>=maxCandidatesPerSource)break}return links}
function extractBingImageCandidates(html){
  const results=[]; const seen=new Set();
  const tiles=html.match(/<a[^>]+class=["']iusc["'][^>]*>/gi)||[];
  for(const tile of tiles){
    const raw=tile.match(/\bm=["']([^"']+)["']/i)?.[1];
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
  const pattern=/\"murl\":\"(https?:[^\"\\]+)\"/g; let match;
  while((match=pattern.exec(html))&&results.length<maxImageCandidates){
    const imageUrl=decode(match[1]);
    if(imageUrl&&!seen.has(imageUrl)&&/^https:/i.test(imageUrl)&&!blockedImage.test(imageUrl)){seen.add(imageUrl);results.push({imageUrl,pageUrl:'',title:''})}
  }
  return results;
}
async function searchImages(query,source,fetchImpl){const scoped=source.domain?`site:${source.domain} ${query}`:query;try{const result=await fetchText(`https://www.bing.com/images/search?q=${encodeURIComponent(scoped)}&form=HDRSC2&setlang=pt-BR`,fetchImpl);return extractBingImageCandidates(result.text)}catch{return[]}}
async function searchSource(query,source,fetchImpl){const scoped=source.domain?`${query} ${source.label}`:query;const endpoint=`https://www.bing.com/search?format=rss&q=${encodeURIComponent(scoped)}&count=12&setlang=pt-BR`;try{const result=await fetchText(endpoint,fetchImpl);const rssItems=result.text.match(/<item>[\s\S]*?<\/item>/gi)||[];const rss=rssItems.map(item=>({url:absoluteUrl(item.match(/<link>([^<]+)<\/link>/i)?.[1]),title:clean(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]),description:clean(item.match(/<description>([\s\S]*?)<\/description>/i)?.[1])})).filter(item=>item.url&&item.title&&validForSource(item.url,source));if(rss.length)return rss.slice(0,maxCandidatesPerSource)}catch{}try{const result=await fetchText(`https://www.bing.com/search?q=${encodeURIComponent(scoped)}&count=12&setlang=pt-BR`,fetchImpl);return extractSearchLinks(result.text,result.url,source)}catch{return[]}}

export async function discoverPublicProducts({query='',sources:selected=['tiktok','shopee'],category='Todos',limit=8}={},fetchImpl=fetch){const sourceIds=(selected||[]).filter(id=>sourceDefinitions[id]).slice(0,4);const term=`${String(query||'produtos em alta').trim()}${category&&category!=='Todos'?` ${category}`:''}`;const sourceResults=await Promise.all(sourceIds.map(id=>searchSource(term,sourceDefinitions[id],fetchImpl)));const candidates=[];const seen=new Set();sourceResults.flat().forEach(item=>{if(item.url&&!seen.has(item.url)){seen.add(item.url);candidates.push(item)}});const imageCandidates=await Promise.all(sourceIds.map(id=>searchImages(term,sourceDefinitions[id],fetchImpl)));imageCandidates.flat().forEach(item=>{if(item?.pageUrl&&validForSource(item.pageUrl,sourceDefinitions.web)&&!seen.has(item.pageUrl)){seen.add(item.pageUrl);candidates.push({url:item.pageUrl,title:item.title||term,description:`Imagem encontrada para ${term}`,image:item.imageUrl})}});const pages=await Promise.all(candidates.slice(0,Math.max(limit*3,12)).map(async candidate=>{try{return{candidate,page:await fetchText(candidate.url,fetchImpl)}}catch{return{candidate,page:null}}}));const products=[];const productKeys=new Set();for(const item of pages){if(!item?.candidate)continue;const source=sourceIds.map(id=>sourceDefinitions[id]).find(def=>validForSource(item.page?.url||item.candidate.url,def))||sourceDefinitions.web;let product=null;if(item.page?.text)product=extractProduct(item.page.text,item.page.url,source,{title:item.candidate.title,description:item.candidate.description,url:item.candidate.url});if(!product?.image){const imageQuery=`${item.candidate.title||term}`;const imageResults=await searchImages(imageQuery,source,fetchImpl);const imageUrls=imageResults.map(result=>result.imageUrl).filter(Boolean);product=extractProduct(item.page?.text||'',item.page?.url||item.candidate.url,source,{title:item.candidate.title,description:item.candidate.description,url:item.candidate.url,image:item.candidate.image||imageUrls[0]||null,method:'public-search-fallback'});if(product&&imageUrls.length)product.images=[product.image,...imageUrls.filter(item=>item!==product.image).slice(0,7)]}if(!product?.image)continue;const ai=await analyzeProductWithOpenAI(product,term);const enriched=ai?mergeAiProduct(product,ai):product;const key=enriched.name.toLowerCase();if(productKeys.has(key))continue;productKeys.add(key);products.push(enriched);if(products.length>=limit)break}
  const warnings=products.length?[]:['Nenhum produto público com imagem foi encontrado. Tente termos mais específicos ou mantenha mais de uma fonte selecionada.'];return{products,warnings,usedAi:products.some(product=>product.sourceMetadata?.aiProvider==='openai'),discoveryMethod:'public-search-plus-openai-research'}}
