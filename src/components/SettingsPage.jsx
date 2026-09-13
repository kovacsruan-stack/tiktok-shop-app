import { Check, Image, Settings, Sparkles } from 'lucide-react'
import { useState } from 'react'

export default function SettingsPage({
  workspace,
  products,
  creationModes = [],
  objectiveOptions = [],
  formats = [],
  creationMode,
  contentObjective,
  selectedFormat,
  onChangeCreationMode,
  onChangeObjective,
  onChangeFormat,
}) {
  const [activeTab, setActiveTab] = useState('geral')

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">CONFIGURAÇÕES</span>
        <h1>Configurações</h1>
        <p>Escolha suas preferências. A IA cuida do restante.</p>
      </div>
    </header>

    <section className="settings-shell">
      <div className="settings-tabs" role="tablist" aria-label="Seções de configurações">
        {[['geral', 'Geral'], ['preferencias', 'Preferências']].map(([id, label]) => (
          <button key={id} className={activeTab === id ? 'settings-tab active' : 'settings-tab'} onClick={() => setActiveTab(id)} role="tab" aria-selected={activeTab === id} type="button">{label}</button>
        ))}
      </div>

      {activeTab === 'geral' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">PROJETO</span><h2>{workspace.name}</h2></div><Check size={18} /></div>
          <div className="setting-row"><div><strong>Status</strong><span>Seu projeto está pronto para criar.</span></div><span className="mock-badge">ATIVO</span></div>
          <div className="setting-row"><div><strong>Seu catálogo</strong><span>{products.length} produto(s) salvo(s).</span></div><Image size={18} /></div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">COMO FUNCIONA</span><h2>Você só precisa aprovar</h2></div><Sparkles size={18} /></div>
          <div className="settings-list">
            <div className="setting-row compact"><div><strong>1. Escolha o produto</strong><span>Selecione ou cadastre o produto que quer divulgar.</span></div></div>
            <div className="setting-row compact"><div><strong>2. A IA prepara</strong><span>Estratégia, cenas, imagens, texto e roteiro.</span></div></div>
            <div className="setting-row compact"><div><strong>3. Você aprova</strong><span>Você decide antes de cada etapa importante.</span></div></div>
            <div className="setting-row compact"><div><strong>4. Publique e acompanhe</strong><span>Salve o conteúdo e veja os resultados.</span></div></div>
          </div>
        </section>
      </div>}

      {activeTab === 'preferencias' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">SEU JEITO DE TRABALHAR</span><h2>Preferências de criação</h2><p>Defina apenas o que você quer controlar.</p></div><Settings size={18} /></div>
          <div className="settings-list">
            <label className="setting-control">
              <span><strong>Autonomia da IA</strong><small>Quanto menos você escolher, mais a IA decide.</small></span>
              <select value={creationMode || ''} onChange={event => onChangeCreationMode?.(event.target.value)}>
                {creationModes.map(mode => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
              </select>
            </label>
            <label className="setting-control">
              <span><strong>Objetivo</strong><small>O resultado que você quer priorizar.</small></span>
              <select value={contentObjective || ''} onChange={event => onChangeObjective?.(event.target.value)}>
                {objectiveOptions.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label className="setting-control">
              <span><strong>Formato</strong><small>Recomendado deixa a IA escolher.</small></span>
              <select value={selectedFormat || ''} onChange={event => onChangeFormat?.(event.target.value)}>
                <option value="">Automático recomendado</option>
                {formats.map(format => <option key={format.id} value={format.id}>{format.name}</option>)}
              </select>
            </label>
          </div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">PADRÃO DO APP</span><h2>IA trabalha. Você aprova.</h2></div><Sparkles size={18} /></div>
          <div className="selection-note"><strong>Menos decisões</strong><span>A IA recomenda a direção mais adequada para cada produto.</span></div>
          <div className="selection-note"><strong>Mais controle</strong><span>Você aprova o que deve avançar.</span></div>
        </section>
      </div>}
    </section>
  </div>
}
