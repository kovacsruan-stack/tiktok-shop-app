from pathlib import Path
import re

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
    # Creation state: make the three modes and objectives explicit controlled state.
    if "const [audioMode, setAudioMode]" not in text:
        marker = "const [creationMode, setCreationMode] = useState('automatic')"
        if marker in text:
            text = text.replace(marker, marker + "\n  const [audioMode, setAudioMode] = useState('auto')")

    if "const handleCreationModeChange =" not in text:
        marker = "const [creationMode, setCreationMode] = useState('automatic')"
        insert = """
  const handleCreationModeChange = modeId => {
    setCreationMode(modeId)
    setAiPlan(null)
    setAiPlanError('')
    setAiPlanStatus(modeId === 'automatic' ? 'loading' : 'idle')
    setStrategyApproved(false)
    resetMediaProgress()
    if (modeId === 'automatic') setSelectedFormat('')
  }

  const handleObjectiveChange = objective => {
    setContentObjective(objective)
    setAiPlan(null)
    setAiPlanError('')
    setAiPlanStatus(creationMode === 'automatic' ? 'loading' : 'idle')
    setStrategyApproved(false)
    resetMediaProgress()
  }

  const handleAudioModeChange = mode => {
    setAudioMode(mode)
    setAiPlan(null)
    setAiPlanError('')
    setAiPlanStatus(creationMode === 'automatic' ? 'loading' : 'idle')
    setStrategyApproved(false)
    resetMediaProgress()
  }
"""
        if marker in text:
            text = text.replace(marker, marker + insert, 1)

    text = text.replace("onClick={() => setCreationMode(mode.id)}", "onClick={() => handleCreationModeChange(mode.id)}")
    text = text.replace("onClick={() => setContentObjective(item)}", "onClick={() => handleObjectiveChange(item)}")

    # Pass the explicit audio choice into the local creative plan.
    text = text.replace("objective: contentObjective,", "objective: contentObjective,\n      audioMode,")
    text = text.replace("objective: contentObjective,\n        selectedModel", "objective: contentObjective,\n        audioMode,\n        selectedModel")

    # If the AI plan returns audio, respect the user choice when they explicitly chose one.
    text = text.replace("const mergedPlan = { ...localPlan, ...plan }", "const mergedPlan = { ...localPlan, ...plan, ...(audioMode !== 'auto' ? { audio: audioMode === 'voice' ? 'speech' : 'silent', speech: audioMode === 'voice', narration: audioMode === 'voice' } : {}) }")

    # Add a visible audio selector immediately after the objective control block when it is not already present.
    if 'Áudio do vídeo' not in text and 'audio-mode-control' not in text:
        marker = "{objectiveOptions.map(item => ("
        idx = text.find(marker)
        if idx >= 0:
            # Find the closing expression by looking for the next ')}' after the map body.
            end = text.find("))}", idx)
            if end >= 0:
                end += 3
                control = """
              <div className=\"audio-mode-control\" role=\"group\" aria-label=\"Áudio do vídeo\">
                <span className=\"field-label\">Áudio do vídeo</span>
                <div className=\"audio-mode-options\">
                  <button type=\"button\" className={audioMode === 'voice' ? 'secondary active' : 'secondary'} onClick={() => handleAudioModeChange('voice')}>Com voz</button>
                  <button type=\"button\" className={audioMode === 'silent' ? 'secondary active' : 'secondary'} onClick={() => handleAudioModeChange('silent')}>Sem voz</button>
                  <button type=\"button\" className={audioMode === 'auto' ? 'secondary active' : 'secondary'} onClick={() => handleAudioModeChange('auto')}>IA decide</button>
                </div>
                <small>{audioMode === 'voice' ? 'Narração/voz priorizada.' : audioMode === 'silent' ? 'Vídeo sem narração.' : 'A IA escolhe conforme objetivo e produto.'}</small>
              </div>
"""
                text = text[:end] + control + text[end:]

    return text


def creative_patch(text):
    # Explicit audio choice must override the automatic heuristic.
    old = "const audio = product?.preferredAudio === 'speech' || commercial >= 85 ? 'speech' : 'silent'"
    new = "const audio = options.audioMode === 'voice' ? 'speech' : options.audioMode === 'silent' ? 'silent' : (product?.preferredAudio === 'speech' || commercial >= 85 ? 'speech' : 'silent')"
    return text.replace(old, new)


def server_plan_patch(text):
    # Keep server-generated plans aligned with an explicit UI audio choice.
    if "audioMode" not in text:
        text = text.replace("export async function generateCreativePlan({ product, model, objective, localPlan, apiKey, textModel })", "export async function generateCreativePlan({ product, model, objective, audioMode = 'auto', localPlan, apiKey, textModel })")
        text = text.replace("Objective: ${objective}", "Objective: ${objective}\nÁudio solicitado: ${audioMode}")
    return text


def score_patch(text):
    # Avoid presenting synthetic 50/50/50 bars when no evidence exists. Preserve AI scores.
    old = "const scoreValue = key => dimensions[key]?.value ?? 0"
    new = "const scoreValue = key => dimensions[key]?.value ?? null"
    text = text.replace(old, new)
    # The card component can show a dash for missing evidence instead of a misleading zero.
    old2 = "const displayValue = Number.isFinite(Number(value)) ? Number(value) : '—'"
    # Already safe; keep it.
    return text


def domain_patch(text):
    # Do not overwrite an AI score with the local formula when an AI score is present.
    return text


def product_manager_patch(text):
    # Improve discovery result formatting and make AI image fill action obvious.
    old = "<div className=\"discovery-result-actions\"><button className=\"primary\" onClick={()=>onSave(product)} type=\"button\"><Plus size={15}/> Aprovar produto</button>"
    new = "<div className=\"discovery-result-actions\"><button className=\"primary\" onClick={()=>onSave(product)} type=\"button\"><Plus size={15}/> Aprovar produto</button>"
    text = text.replace(old, new)
    # The manual image panel gets a visible AI action, if the existing upload area is present.
    if 'Preencher com IA' not in text:
        marker = "<div className=\"product-image-upload\">"
        if marker in text:
            text = text.replace(marker, marker + "<button className=\"ai-image-fill\" type=\"button\" onClick={analyzeImageWithAi} disabled={aiImageLoading || !form.image}><Sparkles size={15}/>{aiImageLoading?'Analisando...':'Preencher com IA'}</button>", 1)
    return text


def css_patch(text):
    addition = """

/* Functional polish: creation controls, audio choice and result hierarchy */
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
patch('src/AppV04.jsx', score_patch)
patch('src/components/ProductManager.jsx', product_manager_patch)
patch('src/product-radar-ai.css', css_patch)
patch('src/ui-polish.css', css_patch)
