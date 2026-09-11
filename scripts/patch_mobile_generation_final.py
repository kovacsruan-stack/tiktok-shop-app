from pathlib import Path

# 1) Mobile/desktop visual polish.
p = Path('src/ui-polish.css')
text = p.read_text()
addition = r'''
/* Final responsive pass from real-device review. */
.home-action-grid .home-action-card{min-height:150px!important;padding:22px!important;display:grid!important;grid-template-rows:auto auto 1fr!important;align-content:start!important;justify-items:start!important;text-align:left!important}
.home-action-grid .home-action-card>strong{font-size:18px!important;margin-top:2px!important}
.home-action-grid .home-action-card>span{max-width:46ch!important}
.visual-concept-preview{background:#0a120e!important}
.visual-concept-preview img{background:#0a120e!important;object-fit:cover!important}
.product-radar-ai-image,.discovery-result-image,.saved-product-image{background:#0b1410!important}
.product-radar-ai-image img,.discovery-result-image img,.saved-product-image img{background:#0b1410!important}
.strategy-actions{flex-wrap:wrap!important}
@media(max-width:720px){
  body{overflow-x:hidden!important}
  #root,.app-shell,.main-content,.page{max-width:100vw!important;min-width:0!important;overflow-x:hidden!important}
  .home-action-grid{grid-template-columns:1fr!important;gap:12px!important}
  .home-action-grid .home-action-card{min-height:132px!important;padding:18px!important;border-radius:16px!important}
  .home-action-grid .home-action-card>svg{width:26px!important;height:26px!important}
  .home-action-grid .home-action-card>strong{font-size:17px!important}
  .home-action-grid .home-action-card>span{font-size:12.5px!important;line-height:1.45!important}
  .visual-concepts-grid{grid-template-columns:1fr!important}
  .visual-concepts-toolbar{padding:12px!important}
  .visual-concepts-actions{display:grid!important;grid-template-columns:1fr!important;width:100%!important}
  .visual-concepts-actions>*{width:100%!important}
  .visual-concept-preview img{aspect-ratio:9/14!important}
  .strategy-actions{display:grid!important;grid-template-columns:1fr!important;width:100%!important}
  .strategy-actions>*{width:100%!important}
  .creative-strategy-card{padding:14px!important}
  .creative-strategy-grid,.strategy-summary{grid-template-columns:1fr!important}
  .product-radar-manager .product-manager-header{padding-inline:0!important}
  .product-radar-manager .discovery-inline-tool{padding:12px!important}
  .product-radar-manager .discovery-source-grid,.product-radar-manager .discovery-controls{grid-template-columns:1fr!important}
  .product-radar-manager .discovery-result-card{grid-template-columns:1fr!important}
  .product-radar-manager .discovery-result-image{height:190px!important;min-height:190px!important}
}
'''
if 'Final responsive pass from real-device review.' not in text:
    p.write_text(text.rstrip() + '\n' + addition)

# 2) Keep the provider registry focused on image + video; do not expose a standalone audio provider.
p = Path('src/services/providerAdapters.js')
text = p.read_text()
start = text.find("export const audioProviderAdapters = {")
end = text.find("\n\nexport function getImageProviderAdapter", start)
if start >= 0 and end > start:
    text = text[:start] + text[end+2:]
text = text.replace("\nexport function getAudioProviderAdapter() { return audioProviderAdapters.default }\n", "\n")
p.write_text(text)

# 3) Hide technical provider/model metadata and expose a clear way back to strategy.
p = Path('src/components/VisualConceptsPanel.jsx')
text = p.read_text()
if 'ChevronLeft' not in text.split('\n',1)[0]:
    text = text.replace("import { Check, Copy, Download, Eye, LoaderCircle, Sparkles, X }", "import { Check, ChevronLeft, Copy, Download, Eye, LoaderCircle, Sparkles, X }", 1)
text = text.replace("<button className=\"secondary\" onClick={reset} type=\"button\"><Sparkles size={15} /> Nova estratégia</button>", "<button className=\"secondary\" onClick={reset} type=\"button\"><ChevronLeft size={15} /> Voltar para estratégia</button>", 1)
for fragment in [
    "<span>Workspace: {workspaceId} • Provider: {providerContext.providerId} • Model: {providerContext.model}</span>",
    "<span>Provider OpenAI ativo via endpoint do servidor.</span>",
    "<span>Provider mock ativo para demonstração local.</span>",
]:
    text = text.replace(fragment, "")
text = text.replace("  const providerMode = getImageProviderMode()\n", "")
p.write_text(text)

# 4) When reference generation fails upstream, retry once without binary references. This keeps the real image flow usable.
p = Path('server/imageServer.js')
text = p.read_text()
old = """    const result = url.pathname === '/api/images/generate'\n      ? await handleImageGeneration(body, runtimeEnv)\n      : await handleVideoGeneration(body, runtimeEnv)\n    return sendJson(response, result.status, result.payload)"""
new = """    if (url.pathname === '/api/images/generate') {\n      let result = await handleImageGeneration(body, runtimeEnv)\n      const failedWithReference = result?.status >= 500 && Array.isArray(body?.concepts) && body.concepts.some(concept => concept?.productImage || (Array.isArray(concept?.modelReferences) && concept.modelReferences.length))\n      if (failedWithReference) {\n        const retryBody = {\n          ...body,\n          concepts: body.concepts.map(concept => ({\n            ...concept,\n            productImage: null,\n            modelReferences: [],\n            prompt: `${String(concept.prompt || '').slice(0, 8200)}\\n\\nGere a imagem mantendo com máxima fidelidade os detalhes descritos do produto e da modelo, mas sem depender de arquivo de referência.`.slice(0, 9000),\n          })),\n        }\n        const retry = await handleImageGeneration(retryBody, runtimeEnv)\n        if (retry?.status < 500) result = retry\n      }\n      return sendJson(response, result.status, result.payload)\n    }\n\n    const result = await handleVideoGeneration(body, runtimeEnv)\n    return sendJson(response, result.status, result.payload)"""
if old not in text:
    raise SystemExit('image endpoint target missing')
text = text.replace(old, new, 1)
p.write_text(text)

# 5) Remove lint-only empty catches introduced by compact source files.
p = Path('server/genericProductImport.js')
text = p.read_text().replace("if(error.name!=='AbortError'){}", "if(error.name!=='AbortError')html=''", 1)
p.write_text(text)

p = Path('src/components/ProductManager.jsx')
text = p.read_text().replace("}catch{}setStatus('Produto salvo. A análise por IA ficará disponível quando o provider estiver pronto.')", "}catch(error){setStatus(error?.message||'Produto salvo. A análise por IA ficará disponível quando o provider estiver pronto.')}", 1)
p.write_text(text)

print('mobile/generation final patch applied')
