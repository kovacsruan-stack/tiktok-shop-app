import { Bot, Check, Image, Settings, Sparkles } from 'lucide-react'
import { useState } from 'react'
import IntegrationsPanel from './IntegrationsPanel'

export default function SettingsPage({
  workspace,
  providers,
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
  onSaveProvider,
  onRemoveProvider,
}) {
  const [activeTab, setActiveTab] = useState('geral')

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">CONFIGURAÇÕES</span>
        <h1>Configurações</h1>
        <p>Escolha como você quer trabalhar. O restante fica por conta da IA.</p>
      </div>
    </header>

    <section className="settings-shell">
      <div className="settings-tabs" role="tablist" aria-label="Seções de configurações">
        {[['geral', 'Geral'], ['ia', 'Conexões'], ['preferencias', 'Preferências']].map(([id, label]) => (
          <button key={id} className={activeTab === id ? 'settings-tab active' : 'settings-tab'} onClick={() => setActiveTab(id)} role="tab" aria-selected={activeTab === id} type="button">{label}</button>
        ))}
      </div>

      {activeTab === 'geral' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">PROJETO</span><h2>{workspace.name}</h2></div><Check size={18} /></div>
          <div className="setting-row"><div><strong>Status</strong><span>{workspace.status}</span></div><span className="mock-badge">ATIVO</span></div>
          <div className="setting-row"><div><strong>Seu catálogo</strong><span>{products.length} produto(s) salvo(s) para criar conteúdo.</span></div><Image size={18} /></div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">COMO FUNCIONA</span><h2>Você só precisa aprovar</h2></div><Sparkles size={18} /></div>
          <div className="settings-list">
            <div className="setting-row compact"><div><strong>1. Escolha o produto</strong><span>Cadastre ou selecione um produto para começar.</span></div></div>
            <div className="setting-row compact"><div><strong>2. A IA prepara tudo</strong><span>Ela sugere estratégia, cenas, imagens, copy e roteiro.</span></div></div>
            <div className="setting-row compact"><div><strong>3. Você aprova</strong><span>Nada avança para a próxima etapa sem sua aprovação.</span></div></div>
            <div className="setting-row compact"><div><strong>4. Gere e acompanhe</strong><span>Produza o conteúdo e veja o que está funcionando.</span></div></div>
          </div>
        </section>
      </div>}

      {activeTab === 'ia' && <section className="panel settings-card">
        <div className="panel-heading"><div><span className="eyebrow">CONEXÕES</span><h2>Serviços de IA</h2><p>Conecte os serviços que o sistema usa para criar imagens, vídeos e inteligência.</p></div><Bot size={18} /></div>
        <IntegrationsPanel providers={providers} onSaveProvider={onSaveProvider} onRemoveProvider={onRemoveProvider} />
      </section>}

      {activeTab === 'preferencias' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">SEU JEITO DE TRABALHAR</span><h2>Padrões de criação</h2><p>Estas escolhas servem como ponto de partida. A IA pode adaptar quando fizer sentido.</p></div><Settings size={18} /></div>
          <div className="settings-list">
            <label className="setting-control">
              <span><strong>Quanto a IA decide</strong><small>Escolha o nível de autonomia.</small></span>
              <select value={creationMode || ''} onChange={event => onChangeCreationMode?.(event.target.value)}>
                {creationModes.map(mode => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
              </select>
            </label>
            <label className="setting-control">
              <span><strong>Objetivo principal</strong><small>O que você quer alcançar nas novas criações.</small></span>
              <select value={contentObjective || ''} onChange={event => onChangeObjective?.(event.target.value)}>
                {objectiveOptions.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label className="setting-control">
              <span><strong>Formato</strong><small>Se deixar automático, a IA escolhe o mais adequado.</small></span>
              <select value={selectedFormat || ''} onChange={event => onChangeFormat?.(event.target.value)}>
                <option value="">Automático recomendado</option>
                {formats.map(format => <option key={format.id} value={format.id}>{format.name}</option>)}
              </select>
            </label>
            <div className="setting-row compact"><div><strong>Aprovação antes de avançar</strong><span>A estratégia, as imagens e o roteiro passam pela sua aprovação.</span></div><Check size={18} /></div>
            <div className="setting-row compact"><div><strong>Idioma</strong><span>Português Brasil.</span></div></div>
            <div className="setting-row compact"><div><strong>Tom</strong><span>Direto, natural e conversacional.</span></div></div>
          </div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">PRINCÍPIO</span><h2>IA trabalha. Você aprova.</h2></div><Sparkles size={18} /></div>
          <div className="selection-note"><strong>Menos decisões repetitivas</strong><span>A IA recomenda a melhor direção com base no produto e no contexto.</span></div>
          <div className="selection-note"><strong>Mais controle</strong><span>Você decide o que entra na próxima etapa antes de gerar.</span></div>
          <div className="selection-note"><strong>Mais economia</strong><span>O sistema evita gerar imagens e vídeos antes de existir uma direção aprovada.</span></div>
        </section>
      </div>}
    </section>
  </div>
}
