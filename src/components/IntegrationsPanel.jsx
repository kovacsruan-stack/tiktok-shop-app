import { useMemo, useState } from 'react'
import {
  Check,
  CircleAlert,
  ExternalLink,
  Link2,
  LoaderCircle,
  Settings,
  Trash2,
  X,
} from 'lucide-react'
import {
  providerOrder,
  providerStatuses,
} from '../data/providerRegistry'

const statusMeta = {
  [providerStatuses.notConfigured]: {
    label: 'Não configurado',
    tone: 'muted',
  },
  [providerStatuses.configuring]: {
    label: 'Configurando',
    tone: 'working',
  },
  [providerStatuses.testing]: {
    label: 'Testando',
    tone: 'working',
  },
  [providerStatuses.connected]: {
    label: 'Conexão mock',
    tone: 'success',
  },
  [providerStatuses.error]: {
    label: 'Erro',
    tone: 'danger',
  },
}

export default function IntegrationsPanel({
  providers,
  onSaveProvider,
  onRemoveProvider,
}) {
  const [activeProviderId, setActiveProviderId] = useState('')
  const [draftKey, setDraftKey] = useState('')
  const [draftError, setDraftError] = useState('')

  const orderedProviders = useMemo(
    () => providerOrder.map(id => providers[id]).filter(Boolean),
    [providers],
  )

  const activeProvider = activeProviderId
    ? providers[activeProviderId]
    : null

  const closeDialog = () => {
    if (activeProvider?.status === providerStatuses.configuring || activeProvider?.status === providerStatuses.testing) {
      return
    }

    setActiveProviderId('')
    setDraftKey('')
    setDraftError('')
  }

  const openDialog = providerId => {
    setActiveProviderId(providerId)
    setDraftKey('')
    setDraftError('')
  }

  const handleSave = () => {
    const trimmedKey = draftKey.trim()

    if (!trimmedKey) {
      setDraftError('Informe uma API Key para simular a conexão.')
      return
    }

    if (trimmedKey.length < 8) {
      setDraftError('Use pelo menos 8 caracteres para validar a UX da conexão.')
      return
    }

    setDraftError('')
    onSaveProvider(activeProviderId, trimmedKey)
  }

  const getPrimaryActionLabel = provider => {
    if (provider.status === providerStatuses.connected) {
      return 'Alterar'
    }

    if (provider.status === providerStatuses.configuring) {
      return 'Configurando...'
    }

    if (provider.status === providerStatuses.testing) {
      return 'Testando...'
    }

    if (provider.status === providerStatuses.error && provider.keyPreview) {
      return 'Alterar'
    }

    return 'Adicionar conexão'
  }

  const getDocsActionLabel = provider => (
    provider.status === providerStatuses.connected
      ? (provider.docsManageLabel || 'Gerenciar API')
      : (provider.docsCreateLabel || 'Abrir página oficial')
  )

  return (
    <>
      <div className="settings-note">
        <Link2 size={18} />
        <div>
          <strong>Integrações preparadas para o futuro</strong>
          <span>
            Esta etapa valida apenas a interface. Nenhuma chave real fica salva
            no frontend e nenhuma conexão externa é feita aqui.
          </span>
        </div>
      </div>

      <div className="integration-grid">
        {orderedProviders.map(provider => {
          const meta = statusMeta[provider.status]
          const isBusy = provider.status === providerStatuses.configuring || provider.status === providerStatuses.testing
          const isConfigured = provider.status === providerStatuses.connected

          return (
            <article className="integration-card" key={provider.id}>
              <div className="integration-card-head">
                <div>
                  <span className="eyebrow">PROVEDOR DE IA</span>
                  <h3>{provider.name}</h3>
                </div>

                <span className="category-chip">{provider.category}</span>
              </div>

              <p>{provider.description}</p>

              <div className="integration-capabilities">
                {provider.capabilities.map(capability => (
                  <span className="pill" key={capability}>
                    {capability}
                  </span>
                ))}
              </div>

              {(provider.defaultModelLabel || provider.runtimeModeLabel) && (
                <div className="integration-meta">
                  <div>
                    <span>Provider</span>
                    <strong>{provider.name}</strong>
                  </div>
                  {provider.defaultModelLabel && (
                    <div>
                      <span>Modelo</span>
                      <strong>{provider.defaultModelLabel}</strong>
                      {provider.technicalModelId && <small>{provider.technicalModelId}</small>}
                    </div>
                  )}
                  {provider.runtimeModeLabel && (
                    <div>
                      <span>Status do vídeo</span>
                      <strong>{provider.runtimeModeLabel}</strong>
                      {provider.audioModeLabel && <small>{provider.audioModeLabel}</small>}
                    </div>
                  )}
                </div>
              )}

              <div className={`integration-status ${meta.tone}`}>
                <span className="status-dot" />
                <strong>{meta.label}</strong>
                <small>
                  {provider.status === providerStatuses.connected
                    ? 'Conexão mock pronta para futura integração segura.'
                    : provider.status === providerStatuses.error
                      ? provider.errorMessage || 'Ajuste a credencial simulada para continuar.'
                      : 'Estado de interface apenas, sem chamada externa nesta etapa.'}
                </small>
              </div>

              {provider.keyPreview && (
                <div className="integration-secret">
                  <span>API Key</span>
                  <strong>{provider.keyPreview}</strong>
                </div>
              )}

              {provider.errorMessage && provider.status === providerStatuses.error && (
                <div className="integration-error-inline">
                  <CircleAlert size={15} />
                  <span>{provider.errorMessage}</span>
                </div>
              )}

              <div className="integration-actions">
                {provider.docsUrl && (
                  <a
                    className="secondary integration-link-button"
                    href={provider.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {getDocsActionLabel(provider)}
                    <ExternalLink size={15} />
                  </a>
                )}

                <button
                  className={isConfigured ? 'secondary' : 'primary'}
                  onClick={() => openDialog(provider.id)}
                  disabled={isBusy}
                  type="button"
                >
                  {isBusy && <LoaderCircle className="spin" size={15} />}
                  {getPrimaryActionLabel(provider)}
                </button>

                {(isConfigured || provider.keyPreview) && (
                  <button
                    className="secondary"
                    onClick={() => onRemoveProvider(provider.id)}
                    disabled={isBusy}
                    type="button"
                  >
                    <Trash2 size={15} />
                    Remover
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {activeProvider && (
        <div className="integration-dialog-backdrop" role="presentation">
          <div
            className="integration-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Configurar ${activeProvider.name}`}
          >
            <div className="integration-dialog-head">
              <div>
                <span className="eyebrow">CONFIGURAR PROVEDOR</span>
                <h3>Configurar {activeProvider.name}</h3>
                <p>
                  Esta chave serve apenas para validar a UX. O valor completo
                  não será salvo no frontend.
                </p>
              </div>

              <button
                className="icon-button"
                onClick={closeDialog}
                type="button"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <label className="integration-field">
              <span>API Key</span>
              <input
                value={draftKey}
                onChange={event => setDraftKey(event.target.value)}
                placeholder="••••••••••••••••••••••"
                type="password"
                autoComplete="off"
              />
            </label>

            {draftError && <div className="integration-error-inline"><CircleAlert size={15} /><span>{draftError}</span></div>}

            <div className="integration-dialog-status">
              <Settings size={16} />
              <span>
                {activeProvider.status === providerStatuses.configuring && 'Configurando interface da conexão...'}
                {activeProvider.status === providerStatuses.testing && 'Testando estado visual da conexão...'}
                {activeProvider.status === providerStatuses.connected && 'Conexão mock salva com sucesso.'}
                {activeProvider.status === providerStatuses.error && (activeProvider.errorMessage || 'Revise a credencial simulada.')}
                {activeProvider.status === providerStatuses.notConfigured && 'Nenhuma conexão real será feita nesta etapa.'}
              </span>
            </div>

            <div className="integration-dialog-actions">
              <button
                className="secondary"
                onClick={closeDialog}
                disabled={activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing}
                type="button"
              >
                Cancelar
              </button>

              <button
                className="primary"
                onClick={handleSave}
                disabled={activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing}
                type="button"
              >
                {(activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing)
                  ? <><LoaderCircle className="spin" size={15} /> Salvando...</>
                  : <><Check size={15} /> Salvar conexão</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
