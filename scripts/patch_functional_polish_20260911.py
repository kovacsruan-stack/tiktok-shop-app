from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def patch(path, fn):
    p = ROOT / path
    text = p.read_text(encoding='utf-8')
    new = fn(text)
    if new != text:
        p.write_text(new, encoding='utf-8')
        print('patched', path)
    else:
        print('unchanged', path)


def app_patch(text):
    # State and handlers live in AppV04; Campaigns must receive those handlers as props.
    if "const [audioMode, setAudioMode]" not in text:
        marker = "const [creationMode, setCreationMode] = useState('assisted')"
        if marker in text:
            text = text.replace(marker, marker + "\n  const [audioMode, setAudioMode] = useState('auto')", 1)

    if "const handleAudioModeChange =" not in text:
        marker = "const handleCreationModeChange = modeId => {"
        if marker in text:
            insert = """
  const handleAudioModeChange = mode => {
    setAudioMode(mode)
    setAiPlan(null)
    setAiPlanError('')
    setAiPlanStatus(creationMode === 'automatic' ? 'loading' : 'idle')
    setStrategyApproved(false)
    resetMediaProgress()
  }
"""
            end = text.find("\n  }", text.find(marker))
            if end >= 0:
                end += len("\n  }")
                text = text[:end] + insert + text[end:]

    # Campaigns prop contract.
    text = text.replace("  setCreationMode,\n  contentObjective,\n  setContentObjective,", "  onChangeCreationMode,\n  contentObjective,\n  onChangeObjective,\n  audioMode,\n  onChangeAudioMode,")
    text = text.replace("handleCreationModeChange(mode.id)", "onChangeCreationMode(mode.id)")
    text = text.replace("handleObjectiveChange(item)", "onChangeObjective(item)")
    text = text.replace("handleAudioModeChange('voice')", "onChangeAudioMode('voice')")
    text = text.replace("handleAudioModeChange('silent')", "onChangeAudioMode('silent')")
    text = text.replace("handleAudioModeChange('auto')", "onChangeAudioMode('auto')")

    # Add the audio control after the objective row in the current compact JSX.
    if 'Áudio do vídeo' not in text:
        objective_row = "      <div className=\"objective-row\">\n        {objectiveOptions.map(item => <button key={item} className={contentObjective === item ? 'filter active' : 'filter'} onClick={() => onChangeObjective(item)} type=\"button\">{item}</button>)}\n      </div>"
        if objective_row in text:
            audio_row = objective_row + """

      <div className="audio-mode-control" role="group" aria-label="Áudio do vídeo">
        <span className="field-label">Áudio do vídeo</span>
        <div className="audio-mode-options">
          <button type="button" className={audioMode === 'voice' ? 'secondary active' : 'secondary'} onClick={() => onChangeAudioMode('voice')}>Com voz</button>
          <button type="button" className={audioMode === 'silent' ? 'secondary active' : 'secondary'} onClick={() => onChangeAudioMode('silent')}>Sem voz</button>
          <button type="button" className={audioMode === 'auto' ? 'secondary active' : 'secondary'} onClick={() => onChangeAudioMode('auto')}>IA decide</button>
        </div>
        <small>{audioMode === 'voice' ? 'Narração/voz priorizada.' : audioMode === 'silent' ? 'Vídeo sem narração.' : 'A IA escolhe conforme objetivo e produto.'}</small>
      </div>"""
            text = text.replace(objective_row, audio_row, 1)

    # Pass props from the App invocation into Campaigns.
    invocation = "creationMode={creationMode} setCreationMode={setCreationMode} contentObjective={contentObjective} setContentObjective={setContentObjective}"
    replacement = "creationMode={creationMode} onChangeCreationMode={handleCreationModeChange} contentObjective={contentObjective} onChangeObjective={handleObjectiveChange} audioMode={audioMode} onChangeAudioMode={handleAudioModeChange}"
    text = text.replace(invocation, replacement)

    # Explicit audio choice must survive the OpenAI plan merge.
    old_merge = "audio: aiPlan.audio || localPlan.audio, budget: aiPlan.budget || localPlan.budget"
    new_merge = "audio: audioMode === 'voice' ? 'speech' : audioMode === 'silent' ? 'silent' : (aiPlan.audio || localPlan.audio), speech: audioMode === 'voice' ? true : audioMode === 'silent' ? false : (aiPlan.speech ?? localPlan.speech), narration: audioMode === 'voice' ? true : audioMode === 'silent' ? false : (aiPlan.narration ?? localPlan.narration), budget: aiPlan.budget || localPlan.budget"
    text = text.replace(old_merge, new_merge)

    # Ensure audio changes retrigger the creative plan.
    text = text.replace("[analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId]", "[analysis, audioMode, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId]")
    text = text.replace("[aiPlan, analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId]", "[aiPlan, analysis, audioMode, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId]")

    # Persist the audio preference in drafts.
    text = text.replace("contentObjective,\n      creationMode,", "contentObjective,\n      audioMode,\n      creationMode,")
    text = text.replace("[activePlan, approvedCreatives, contentObjective, copyDraft", "[activePlan, approvedCreatives, audioMode, contentObjective, copyDraft")

    return text


def creative_patch(text):
    old = "const audio = product?.preferredAudio === 'speech' || commercial >= 85 ? 'speech' : 'silent'"
    new = "const audio = options.audioMode === 'voice' ? 'speech' : options.audioMode === 'silent' ? 'silent' : (product?.preferredAudio === 'speech' || commercial >= 85 ? 'speech' : 'silent')"
    return text.replace(old, new)


def server_plan_patch(text):
    if "audioMode = 'auto'" not in text:
        text = text.replace("export async function generateCreativePlan({ product, model, objective, localPlan, apiKey, textModel })", "export async function generateCreativePlan({ product, model, objective, audioMode = 'auto', localPlan, apiKey, textModel })")
    text = text.replace("Objective: ${objective}", "Objective: ${objective}\nÁudio solicitado: ${audioMode}")
    return text


def product_card_patch(text):
    old = "const scoreItems = [['Viral', 'viral'], ['Vídeo IA', 'aiVideo'], ['Demo', 'demo'], ['Comercial', 'commercial'], ['Oportunidade', 'opportunity']]"
    new = "const scoreItems = [['Tendência', 'trend'], ['Vídeo IA', 'aiVideoFeasibility'], ['Comercial', 'commercialPotential'], ['Demonstração', 'demonstrability'], ['Oportunidade', 'opportunity']]"
    text = text.replace(old, new)
    old_map = "{scoreItems.slice(0, 3).map(([itemLabel, key]) => <Score key={key} label={itemLabel} value={product[key]} />)}"
    new_map = "{scoreItems.slice(0, 3).map(([itemLabel, key]) => <Score key={key} label={itemLabel} value={product.opportunityScore?.dimensions?.[key]?.value ?? product[key]} />)}"
    return text.replace(old_map, new_map)


def domain_patch(text):
    # Prevent repeated "Análise preliminar." suffixes after each normalization pass.
    old = "normalizedProduct.reason = normalizedProduct.research ? `${normalizedProduct.reason || 'Produto analisado pela IA.'} ${normalizedProduct.research.status}.` : normalizedProduct.reason"
    new = "normalizedProduct.reason = normalizedProduct.research ? String(normalizedProduct.reason || 'Produto analisado pela IA.').replace(/(?:\\s*(?:Análise preliminar|Análise por IA \\+ pesquisa web|Estimativa local)\\.)+$/i, '').trim() : normalizedProduct.reason"
    return text.replace(old, new)


def product_manager_patch(text):
    # The upload area is represented by a label in the current ProductManager. Add a clear AI action beside it.
    if 'Preencher com IA' not in text:
        marker = "<label className=\"product-image-upload\">"
        if marker in text:
            replacement = marker + "<button className=\"ai-image-fill\" type=\"button\" onClick={analyzeImageWithAi} disabled={aiImageLoading || !form.image}><Sparkles size={15}/>{aiImageLoading?'Analisando...':'Preencher com IA'}</button>"
            text = text.replace(marker, replacement, 1)
    return text


def css_patch(text):
    addition = """

/* Functional polish: creation controls, audio choice, scoring and result hierarchy */
.home-brand-line { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; line-height: 1.1; margin: 2px 0 12px; }
.home-brand-line strong { display: block; }
.home-brand-line span { display: block; color: rgba(235,245,239,.58); font-size: 12px; }
.audio-mode-control { margin-top: 18px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,.08); display: grid; gap: 8px; }
.audio-mode-control .field-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.audio-mode-options { display: flex; flex-wrap: wrap; gap: 8px; }
.audio-mode-options .secondary.active { border-color: #a8ff22; color: #a8ff22; background: rgba(168,255,34,.08); }
.audio-mode-control small { color: rgba(235,245,239,.62); }
.discovery-result-card { min-height: 190px; }
.discovery-result-image { background: #0c1712; overflow: hidden; }
.discovery-result-image img { width: 100%; height: 100%; object-fit: contain; display: block; }
.discovery-result-body { min-width: 0; }
.discovery-result-body h3 { line-height: 1.2; margin: 7px 0; }
.discovery-result-body p { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.discovery-result-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ai-image-fill { display: inline-flex; align-items: center; gap: 8px; border: 1px solid rgba(168,255,34,.35); background: rgba(168,255,34,.07); color: #a8ff22; border-radius: 12px; padding: 10px 14px; font-weight: 700; cursor: pointer; }
.ai-image-fill:disabled { opacity: .45; cursor: not-allowed; }
@media (max-width: 760px) {
  .audio-mode-options { display: grid; grid-template-columns: 1fr; }
  .audio-mode-options button { width: 100%; }
  .discovery-result-card { grid-template-columns: 1fr; }
  .discovery-result-image { min-height: 180px; }
}
"""
    if '/* Functional polish: creation controls' not in text:
        text += addition
    return text


patch('src/AppV04.jsx', app_patch)
patch('src/data/creativeDirector.js', creative_patch)
patch('server/creativePlan.js', server_plan_patch)
patch('src/AppV04.jsx', product_card_patch)
patch('src/data/productDomain.js', domain_patch)
patch('src/components/ProductManager.jsx', product_manager_patch)
patch('src/product-radar-ai.css', css_patch)
patch('src/ui-polish.css', css_patch)
