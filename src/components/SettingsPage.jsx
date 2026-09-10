import { Bot, Check, Image, Settings, Sparkles } from 'lucide-react'
import { useState } from 'react'
import IntegrationsPanel from './IntegrationsPanel'

export default function SettingsPage({ workspace, providers, products, modelBases, onSaveProvider, onRemoveProvider }) {
  const [activeTab, setActiveTab] = useState('integracoes')
  const providerCount = Object.keys(providers).length
  const videoProvider = providers.google

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">CONFIGURAÇÕES • V0.9</span>
        <h1>Configurações</h1>
        <p>Conecte os providers reais sem expor suas credenciais no navegador.</p>
      </div>
    </header>

    <section className="settings-shell">
      <div className="settings-tabs" role="tablist" aria-label="Seções de configurações">
        {[['geral', 'Geral'], ['integracoes', 'Integrações'], ['preferencias', 'Preferências']].map(([id, label]) => (
          <button key={id} className={activeTab === id ? 'settings-tab active' : 'settings-tab'} onClick={() => setActiveTab(id)} role="tab" aria-selected={activeTab === id} type="button">{label}</button>
        ))}
      </div>

      {activeTab === 'geral' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">WORKSPACE</span><h2>{workspace.name}</h2></div><Check size={18} /></div>
          <div className="setting-row"><div><strong>Status</strong><span>{workspace.status}</span></div><span className="mock-badge">ATIVO</span></div>
          <div className="setting-row"><div><strong>Criado em</strong><span>{new Date(workspace.createdAt).toLocaleDateString('pt-BR')}</span></div><Sparkles size={18} /></div>
          <div className="setting-row"><div><strong>Escopo atual</strong><span>{products.length} produto(s), {modelBases.length} model base e {providerCount} integrações preparadas.</span></div><Settings size={18} /></div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">SEGURANÇA</span><h2>Guardrails atuais</h2></div><Settings size={18} /></div>
          <div className="settings-list">
            <div className="setting-row compact"><div><strong>Sem chaves no frontend</strong><span>As API Keys reais são enviadas ao backend e não são gravadas em JSX, VITE_* ou localStorage.</span></div></div>
            <div className="setting-row compact"><div><strong>Armazenamento criptografado</strong><span>O backend guarda as credenciais em formato criptografado usando PROVIDER_SECRET_KEY.</span></div></div>
            <div className="setting-row compact"><div><strong>Mock preservado</strong><span>O app continua podendo operar em modo mock enquanto nenhum provider real estiver configurado.</span></div></div>
          </div>
        </section>
      </div>}

      {activeTab === 'integracoes' && <section className="panel settings-card">
        <div className="panel-heading"><div><span className="eyebrow">INTEGRAÇÕES</span><h2>Provedores de IA</h2><p>Configure uma vez e o backend passa a usar a credencial salva nas gerações.</p></div><Settings size={18} /></div>
        {videoProvider && <div className="settings-video-highlight"><div><span className="eyebrow">VÍDEO</span><strong>Provider padrão: {videoProvider.name}</strong><span>Modelo: {videoProvider.defaultModelLabel || 'Gemini Omni 1.1 Flash'}</span><span>Status atual: {videoProvider.runtimeModeLabel || 'Modo de teste'}</span></div>{videoProvider.technicalModelId && <small>{videoProvider.technicalModelId}</small>}</div>}
        <IntegrationsPanel providers={providers} onSaveProvider={onSaveProvider} onRemoveProvider={onRemoveProvider} />
      </section>}

      {activeTab === 'preferencias' && <div className="settings-grid">
        <section className="panel settings-card"><div className="panel-heading"><div><span className="eyebrow">PREFERÊNCIAS</span><h2>Operação da equipe</h2></div><Bot size={18} /></div><div className="settings-list"><div className="setting-row compact"><div><strong>Aprovação obrigatória</strong><span>Estratégia, conceitos e storyboard seguem dependentes de aprovação explícita.</span></div></div><div className="setting-row compact"><div><strong>Mock primeiro</strong><span>O time pode validar experiência e layout antes de conectar um provider real.</span></div></div><div className="setting-row compact"><div><strong>Adapters preservados</strong><span>ImageProvider, VideoProvider e AudioProvider continuam separados para permitir evolução sem quebrar o fluxo.</span></div></div></div></section>
        <section className="panel settings-card"><div className="panel-heading"><div><span className="eyebrow">BACKEND</span><h2>Credenciais por workspace</h2></div><Image size={18} /></div><div className="selection-note"><strong>Proteção do armazenamento</strong><span>Defina PROVIDER_SECRET_KEY no ambiente do servidor antes de cadastrar credenciais pela interface.</span></div><div className="selection-note"><strong>Providers atuais</strong><span>OpenAI e Google já possuem teste real de autenticação. Áudio permanece reservado para uma integração futura.</span></div></section>
      </div>}
    </section>
  </div>
}
