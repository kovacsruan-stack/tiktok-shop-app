import { Bot, Check, Image, Settings, Sparkles } from 'lucide-react'
import { useState } from 'react'
import IntegrationsPanel from './IntegrationsPanel'

export default function SettingsPage({
  workspace,
  providers,
  products,
  modelBases,
  onSaveProvider,
  onRemoveProvider,
}) {
  const [activeTab, setActiveTab] = useState('integracoes')
  const providerCount = Object.keys(providers).length
  const videoProvider = providers.google

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">CONFIGURAÇÕES • V0.6</span>
        <h1>Configurações</h1>
        <p>Prepare o ambiente do produto sem alterar o fluxo atual de Criativos e Storyboard.</p>
      </div>
    </header>

    <section className="settings-shell">
      <div className="settings-tabs" role="tablist" aria-label="Seções de configurações">
        {[
          ['geral', 'Geral'],
          ['integracoes', 'Integrações'],
          ['preferencias', 'Preferências'],
        ].map(([id, label]) => (
          <button
            key={id}
            className={activeTab === id ? 'settings-tab active' : 'settings-tab'}
            onClick={() => setActiveTab(id)}
            role="tab"
            aria-selected={activeTab === id}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'geral' && (
        <div className="settings-grid">
          <section className="panel settings-card">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">WORKSPACE</span>
                <h2>{workspace.name}</h2>
              </div>
              <Check size={18} />
            </div>
            <div className="setting-row">
              <div>
                <strong>Status</strong>
                <span>{workspace.status}</span>
              </div>
              <span className="mock-badge">ATIVO</span>
            </div>
            <div className="setting-row">
              <div>
                <strong>Criado em</strong>
                <span>{new Date(workspace.createdAt).toLocaleDateString('pt-BR')}</span>
              </div>
              <Sparkles size={18} />
            </div>
            <div className="setting-row">
              <div>
                <strong>Escopo inicial</strong>
                <span>{products.length} produto(s), {modelBases.length} model base e {providerCount} integrações preparadas.</span>
              </div>
              <Settings size={18} />
            </div>
          </section>

          <section className="panel settings-card">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">SEGURANÇA</span>
                <h2>Guardrails atuais</h2>
              </div>
              <Settings size={18} />
            </div>
            <div className="settings-list">
              <div className="setting-row compact">
                <div>
                  <strong>Sem chaves no frontend</strong>
                  <span>Nenhuma credencial real é salva em JSX, `VITE_*`, `localStorage` ou `sessionStorage`.</span>
                </div>
              </div>
              <div className="setting-row compact">
                <div>
                  <strong>Imagem mock preservada</strong>
                  <span>`VITE_IMAGE_PROVIDER=mock` continua sendo o comportamento padrão do app.</span>
                </div>
              </div>
              <div className="setting-row compact">
                <div>
                  <strong>Workspace-first</strong>
                  <span>Providers, produtos e model base já nascem com identificação do workspace mock atual.</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'integracoes' && (
        <section className="panel settings-card">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">INTEGRAÇÕES</span>
              <h2>Provedores preparados</h2>
              <p>Conexões simuladas para validar a UX antes de integrar credenciais reais no backend por workspace.</p>
            </div>
            <Settings size={18} />
          </div>
          {videoProvider && (
            <div className="settings-video-highlight">
              <div>
                <span className="eyebrow">VÍDEO</span>
                <strong>Provider padrão: {videoProvider.name}</strong>
                <span>Modelo: {videoProvider.defaultModelLabel || 'Gemini Omni 1.1 Flash'}</span>
                <span>Status atual: {videoProvider.runtimeModeLabel || 'Modo de teste'}</span>
              </div>
              {videoProvider.technicalModelId && (
                <small>{videoProvider.technicalModelId}</small>
              )}
            </div>
          )}
          <IntegrationsPanel
            providers={providers}
            onSaveProvider={onSaveProvider}
            onRemoveProvider={onRemoveProvider}
          />
        </section>
      )}

      {activeTab === 'preferencias' && (
        <div className="settings-grid">
          <section className="panel settings-card">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">PREFERÊNCIAS</span>
                <h2>Operação da equipe</h2>
              </div>
              <Bot size={18} />
            </div>
            <div className="settings-list">
              <div className="setting-row compact">
                <div>
                  <strong>Aprovação obrigatória</strong>
                  <span>Estratégia, conceitos e storyboard seguem dependentes de aprovação explícita.</span>
                </div>
              </div>
              <div className="setting-row compact">
                <div>
                  <strong>Mock primeiro</strong>
                  <span>O time pode validar experiência e layout antes de conectar qualquer provider real.</span>
                </div>
              </div>
              <div className="setting-row compact">
                <div>
                  <strong>Núcleo multiusuário preparado</strong>
                  <span>O domínio já separa workspace, integrações, produtos, bases de modelo e gerações para evolução futura.</span>
                </div>
              </div>
            </div>
          </section>

          <section className="panel settings-card">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">PRÓXIMA CAMADA</span>
                <h2>Adapters e backend</h2>
              </div>
              <Image size={18} />
            </div>
            <div className="selection-note">
              <strong>Credenciais por usuário</strong>
              <span>Na próxima etapa, a credencial do usuário deve ser enviada ao backend e associada ao workspace de forma segura.</span>
            </div>
            <div className="selection-note">
              <strong>Providers futuros</strong>
              <span>ImageProvider, VideoProvider e AudioProvider já têm espaço reservado sem alterar o provider mock atual.</span>
            </div>
          </section>
        </div>
      )}
    </section>
  </div>
}
