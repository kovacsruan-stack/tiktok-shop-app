import { useEffect, useMemo, useState } from 'react'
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
  [providerStatuses.notConfigured]: { label: 'Não configurado', tone: 'muted' },
  [providerStatuses.configuring]: { label: 'Salvando', tone: 'working' },
  [providerStatuses.testing]: { label: 'Testando API', tone: 'working' },
  [providerStatuses.connected]: { label: 'Conectado', tone: 'success' },
  [providerStatuses.error]: { label: 'Erro', tone: 'danger' },
}

export default function IntegrationsPanel({ providers, onSaveProvider, onRemoveProvider }) {
  const [activeProviderId, setActiveProviderId] = useState('')
  const [draftKey, setDraftKey] = useState('')
  const [draftError, setDraftError] = useState('')
  const [tiktokStatus, setTiktokStatus] = useState({ loading: true, connected: false, shopName: '' })

  const orderedProviders = useMemo(
    () => providerOrder.map(id => providers[id]).filter(Boolean),
    [providers],
  )

  const activeProvider = activeProviderId ? providers[activeProviderId] : null

  useEffect(() => {
    let active = true
    fetch('/api/tiktok/status')
      .then(response => response.ok ? response.json() : Promise.reject(new Error('status unavailable')))
      .then(payload => {
        if (!active) return
        const connection = payload.connections?.[0]
        setTiktokStatus({
          loading: false,
          connected: Boolean(connection?.connected),
          shopName: connection?.shopName || connection?.sellerName || '',
        })
      })
      .catch(() => active && setTiktokStatus({ loading: false, connected: false, shopName: '' }))
    return () => { active = false }
  }, [])

  const closeDialog = () => {
    if (activeProvider?.status === providerStatuses.configuring || activeProvider?.status === providerStatuses.testing) return
    setActiveProviderId('')
    setDraftKey('')
    setDraftError('')
  }

  const openDialog = providerId => {
    setActiveProviderId(providerId)
    setDraftKey('')
    setDraftError('')
  }

  const handleSave = async () => {
    const trimmedKey = draftKey.trim()
    if (!trimmedKey) {
      setDraftError('Informe uma API Key.')
      return
    }
    if (trimmedKey.length < 8) {
      setDraftError('A API Key parece curta demais.')
      return
    }
    setDraftError('')
    await onSaveProvider(activeProviderId, trimmedKey)
  }

  const getPrimaryActionLabel = provider => {
    if (provider.status === providerStatuses.connected) return 'Alterar'
    if (provider.status === providerStatuses.configuring) return 'Salvando...'
    if (provider.status === providerStatuses.testing) return 'Testando...'
    if (provider.status === providerStatuses.error && provider.keyPreview) return 'Tentar novamente'
    return 'Adicionar API Key'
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
          <strong>Credenciais seguras no backend</strong>
          <span>As chaves são enviadas diretamente ao servidor, armazenadas criptografadas e nunca ficam no frontend ou no localStorage.</span>
        </div>
      </div>

      <article className="integration-card" style={{ marginBottom: 16 }}>
        <div className="integration-card-head">
          <div><span className="eyebrow">TIKTOK SHOP</span><h3>Conectar loja</h3></div>
          <span className={`category-chip ${tiktokStatus.connected ? 'success' : ''}`}>{tiktokStatus.loading ? 'Verificando...' : tiktokStatus.connected ? 'Conectado' : 'Não conectado'}</span>
        </div>
        <p>Autorize uma loja do TikTok Shop para que o Achados em 1 Min possa evoluir para fluxos reais de produtos, catálogo e performance.</p>
        {tiktokStatus.shopName && <div className="integration-secret"><span>Loja</span><strong>{tiktokStatus.shopName}</strong></div>}
        <div className="integration-actions">
          <button className="primary" type="button" onClick={() => { window.location.href = '/api/tiktok/authorize' }} disabled={tiktokStatus.loading}>
            <Link2 size={15} />{tiktokStatus.connected ? 'Reconectar loja' : 'Conectar TikTok Shop'}
          </button>
          <a className="secondary integration-link-button" href="https://partner.tiktokshop.com/" target="_blank" rel="noreferrer">Partner Center<ExternalLink size={15} /></a>
        </div>
      </article>

      <div className="integration-grid">
        {orderedProviders.map(provider => {
          const meta = statusMeta[provider.status]
          const isBusy = provider.status === providerStatuses.configuring || provider.status === providerStatuses.testing
          const isConfigured = provider.status === providerStatuses.connected

          return (
            <article className="integration-card" key={provider.id}>
              <div className="integration-card-head">
                <div><span className="eyebrow">PROVEDOR DE IA</span><h3>{provider.name}</h3></div>
                <span className="category-chip">{provider.category}</span>
              </div>
              <p>{provider.description}</p>
              <div className="integration-capabilities">
                {provider.capabilities.map(capability => <span className="pill" key={capability}>{capability}</span>)}
              </div>

              {(provider.defaultModelLabel || provider.runtimeModeLabel) && (
                <div className="integration-meta">
                  <div><span>Provider</span><strong>{provider.name}</strong></div>
                  {provider.defaultModelLabel && <div><span>Modelo</span><strong>{provider.defaultModelLabel}</strong>{provider.technicalModelId && <small>{provider.technicalModelId}</small>}</div>}
                  {provider.runtimeModeLabel && <div><span>Status do vídeo</span><strong>{provider.runtimeModeLabel}</strong>{provider.audioModeLabel && <small>{provider.audioModeLabel}</small>}</div>}
                </div>
              )}

              <div className={`integration-status ${meta.tone}`}>
                <span className="status-dot" />
                <strong>{meta.label}</strong>
                <small>
                  {provider.status === providerStatuses.connected
                    ? 'Credencial armazenada no backend e validada contra o provider.'
                    : provider.status === providerStatuses.error
                      ? provider.errorMessage || 'Verifique a credencial e tente novamente.'
                      : 'A chave será validada no servidor antes de ser considerada conectada.'}
                </small>
              </div>

              {provider.keyPreview && <div className="integration-secret"><span>API Key</span><strong>{provider.keyPreview}</strong></div>}
              {provider.errorMessage && provider.status === providerStatuses.error && <div className="integration-error-inline"><CircleAlert size={15} /><span>{provider.errorMessage}</span></div>}

              <div className="integration-actions">
                {provider.docsUrl && <a className="secondary integration-link-button" href={provider.docsUrl} target="_blank" rel="noreferrer">{getDocsActionLabel(provider)}<ExternalLink size={15} /></a>}
                <button className={isConfigured ? 'secondary' : 'primary'} onClick={() => openDialog(provider.id)} disabled={isBusy} type="button">
                  {isBusy && <LoaderCircle className="spin" size={15} />}{getPrimaryActionLabel(provider)}
                </button>
                {(isConfigured || provider.keyPreview) && <button className="secondary" onClick={() => onRemoveProvider(provider.id)} disabled={isBusy} type="button"><Trash2 size={15} />Remover</button>}
              </div>
            </article>
          )
        })}
      </div>

      {activeProvider && (
        <div className="integration-dialog-backdrop" role="presentation">
          <div className="integration-dialog" role="dialog" aria-modal="true" aria-label={`Configurar ${activeProvider.name}`}>
            <div className="integration-dialog-head">
              <div><span className="eyebrow">CONFIGURAR PROVEDOR</span><h3>Configurar {activeProvider.name}</h3><p>A chave é enviada por HTTPS ao backend e armazenada criptografada.</p></div>
              <button className="icon-button" onClick={closeDialog} type="button" aria-label="Fechar"><X size={18} /></button>
            </div>
            <label className="integration-field"><span>API Key</span><input value={draftKey} onChange={event => setDraftKey(event.target.value)} placeholder="Cole sua API Key" type="password" autoComplete="off" /></label>
            {draftError && <div className="integration-error-inline"><CircleAlert size={15} /><span>{draftError}</span></div>}
            <div className="integration-dialog-status"><Settings size={16} /><span>{activeProvider.status === providerStatuses.configuring && 'Salvando credencial no backend...'}{activeProvider.status === providerStatuses.testing && 'Testando a API do provider...'}{activeProvider.status === providerStatuses.connected && 'Credencial conectada e validada.'}{activeProvider.status === providerStatuses.error && (activeProvider.errorMessage || 'Revise a credencial.')}{activeProvider.status === providerStatuses.notConfigured && 'Nenhuma credencial configurada.'}</span></div>
            <div className="integration-dialog-actions">
              <button className="secondary" onClick={closeDialog} disabled={activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing} type="button">Cancelar</button>
              <button className="primary" onClick={handleSave} disabled={activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing} type="button">
                {(activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing) ? <><LoaderCircle className="spin" size={15} /> Salvando...</> : <><Check size={15} /> Salvar e testar</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
