import { Bot, Check, Image, Settings, Sparkles, Video } from 'lucide-react'
import { useState } from 'react'
import IntegrationsPanel from './IntegrationsPanel'

export default function SettingsPage({ workspace, providers, products, modelBases, onSaveProvider, onRemoveProvider }) {
  const [activeTab, setActiveTab] = useState('geral')
  const providerCount = Object.keys(providers).length

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">CONFIGURAÇÕES</span>
        <h1>Configurações</h1>
        <p>Defina os padrões do seu fluxo e configure os serviços de IA usados pelo projeto.</p>
      </div>
    </header>

    <section className="settings-shell">
      <div className="settings-tabs" role="tablist" aria-label="Seções de configurações">
        {[['geral', 'Geral'], ['ia', 'Inteligência artificial'], ['preferencias', 'Preferências']].map(([id, label]) => (
          <button key={id} className={activeTab === id ? 'settings-tab active' : 'settings-tab'} onClick={() => setActiveTab(id)} role="tab" aria-selected={activeTab === id} type="button">{label}</button>
        ))}
      </div>

      {activeTab === 'geral' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">PROJETO</span><h2>{workspace.name}</h2></div><Check size={18} /></div>
          <div className="setting-row"><div><strong>Status</strong><span>{workspace.status}</span></div><span className="mock-badge">ATIVO</span></div>
          <div className="setting-row"><div><strong>Criado em</strong><span>{new Date(workspace.createdAt).toLocaleDateString('pt-BR')}</span></div><Sparkles size={18} /></div>
          <div className="setting-row"><div><strong>Seu catálogo</strong><span>{products.length} produto(s) salvo(s) para criar conteúdo.</span></div><Image size={18} /></div>
          <div className="setting-row"><div><strong>Modelos</strong><span>{modelBases.length} modelo(s) disponível(is) para o fluxo.</span></div><Bot size={18} /></div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">COMO FUNCIONA</span><h2>Fluxo de criação</h2></div><Sparkles size={18} /></div>
          <div className="settings-list">
            <div className="setting-row compact"><div><strong>1. Cadastre o produto</strong><span>Por link ou manualmente, com possibilidade de enviar a imagem do produto.</span></div></div>
            <div className="setting-row compact"><div><strong>2. A IA prepara a criação</strong><span>Estratégia, criativos e storyboard são montados a partir do produto selecionado.</span></div></div>
            <div className="setting-row compact"><div><strong>3. Você aprova</strong><span>O fluxo avança somente depois da sua aprovação.</span></div></div>
            <div className="setting-row compact"><div><strong>4. Gere e acompanhe</strong><span>Produza vídeo, organize o conteúdo e acompanhe os resultados.</span></div></div>
          </div>
        </section>
      </div>}

      {activeTab === 'ia' && <section className="panel settings-card">
        <div className="panel-heading"><div><span className="eyebrow">INTELIGÊNCIA ARTIFICIAL</span><h2>Provedores de IA</h2><p>Configure os serviços usados para gerar imagens e vídeos.</p></div><Bot size={18} /></div>
        <IntegrationsPanel providers={providers} onSaveProvider={onSaveProvider} onRemoveProvider={onRemoveProvider} />
      </section>}

      {activeTab === 'preferencias' && <div className="settings-grid">
        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">FLUXO DE TRABALHO</span><h2>Padrões de criação</h2></div><Settings size={18} /></div>
          <div className="settings-list">
            <div className="setting-row compact"><div><strong>Aprovação antes de avançar</strong><span>A estratégia, os conceitos visuais e o storyboard passam pela sua aprovação antes da próxima etapa.</span></div><Check size={18} /></div>
            <div className="setting-row compact"><div><strong>Formato padrão</strong><span>9:16, pensado para TikTok, Reels e Shorts.</span></div><Video size={18} /></div>
            <div className="setting-row compact"><div><strong>Idioma</strong><span>Português Brasil.</span></div></div>
            <div className="setting-row compact"><div><strong>Tom</strong><span>Direto, natural e conversacional.</span></div></div>
          </div>
        </section>

        <section className="panel settings-card">
          <div className="panel-heading"><div><span className="eyebrow">PRINCÍPIO DO PRODUTO</span><h2>IA trabalha. Você aprova.</h2></div><Sparkles size={18} /></div>
          <div className="selection-note"><strong>Menos decisões repetitivas</strong><span>A IA recomenda a melhor direção com base no produto e no contexto da criação.</span></div>
          <div className="selection-note"><strong>Mais controle</strong><span>Você continua decidindo o que entra na próxima etapa antes de gerar o material.</span></div>
          <div className="selection-note"><strong>Mock quando necessário</strong><span>Os modos de teste continuam disponíveis para validar a experiência sem depender de um provider real.</span></div>
        </section>
      </div>}
    </section>
  </div>
}
