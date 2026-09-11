import { useMemo, useState } from 'react'
import { Check, CircleAlert, ExternalLink, LoaderCircle, Settings, Trash2, X } from 'lucide-react'
import { providerOrder, providerStatuses } from '../data/providerRegistry'

const statusMeta = {
  [providerStatuses.notConfigured]: { label: 'Ainda não conectado', tone: 'muted' },
  [providerStatuses.configuring]: { label: 'Salvando', tone: 'working' },
  [providerStatuses.testing]: { label: 'Testando', tone: 'working' },
  [providerStatuses.connected]: { label: 'Pronto', tone: 'success' },
  [providerStatuses.error]: { label: 'Precisa de atenção', tone: 'danger' },
}

export default function IntegrationsPanel({ providers, onSaveProvider, onRemoveProvider }) {
  const [activeProviderId, setActiveProviderId] = useState('')
  const [draftKey, setDraftKey] = useState('')
  const [draftError, setDraftError] = useState('')
  const orderedProviders = useMemo(() => providerOrder.map(id => providers[id]).filter(Boolean), [providers])
  const activeProvider = activeProviderId ? providers[activeProviderId] : null

  const closeDialog = () => {
    if (activeProvider?.status === providerStatuses.configuring || activeProvider?.status === providerStatuses.testing) return
    setActiveProviderId(''); setDraftKey(''); setDraftError('')
  }

  const openDialog = providerId => { setActiveProviderId(providerId); setDraftKey(''); setDraftError('') }

  const handleSave = async () => {
    const trimmedKey = draftKey.trim()
    if (!trimmedKey) { setDraftError('Cole a chave de acesso para continuar.'); return }
    if (trimmedKey.length < 8) { setDraftError('A chave parece incompleta.'); return }
    setDraftError('')
    await onSaveProvider(activeProviderId, trimmedKey)
  }

  const getPrimaryActionLabel = provider => {
    if (provider.status === providerStatuses.connected) return 'Alterar conexão'
    if (provider.status === providerStatuses.configuring) return 'Salvando...'
    if (provider.status === providerStatuses.testing) return 'Testando...'
    if (provider.status === providerStatuses.error && provider.keyPreview) return 'Tentar novamente'
    return 'Conectar'
  }

  const getDocsActionLabel = provider => provider.status === providerStatuses.connected ? (provider.docsManageLabel || 'Gerenciar conta') : (provider.docsCreateLabel || 'Obter acesso')

  return <>
    <div className="settings-note"><Settings size={18} /><div><strong>Conexões de IA</strong><span>Conecte cada serviço uma vez. O sistema usa a opção certa em cada etapa e mantém as chaves protegidas no servidor.</span></div></div>

    <div className="integration-grid">
      {orderedProviders.map(provider => {
        const meta = statusMeta[provider.status]
        const isBusy = provider.status === providerStatuses.configuring || provider.status === providerStatuses.testing
        const isConfigured = provider.status === providerStatuses.connected
        return <article className="integration-card" key={provider.id}>
          <div className="integration-card-head"><div><span className="eyebrow">SERVIÇO</span><h3>{provider.name}</h3></div></div>
          <p>{provider.description}</p>
          <div className={`integration-status ${meta.tone}`}><span className="status-dot" /><strong>{meta.label}</strong><small>{provider.status === providerStatuses.connected ? 'Tudo pronto para usar.' : provider.status === providerStatuses.error ? provider.errorMessage || 'Revise a conexão e tente novamente.' : 'A conexão será verificada antes do uso.'}</small></div>
          {provider.keyPreview && <div className="integration-secret"><span>Conexão</span><strong>{provider.keyPreview}</strong></div>}
          {provider.errorMessage && provider.status === providerStatuses.error && <div className="integration-error-inline"><CircleAlert size={15} /><span>{provider.errorMessage}</span></div>}
          <div className="integration-actions">
            {provider.docsUrl && <a className="secondary integration-link-button" href={provider.docsUrl} target="_blank" rel="noreferrer">{getDocsActionLabel(provider)}<ExternalLink size={15} /></a>}
            <button className={isConfigured ? 'secondary' : 'primary'} onClick={() => openDialog(provider.id)} disabled={isBusy} type="button">{isBusy && <LoaderCircle className="spin" size={15} />}{getPrimaryActionLabel(provider)}</button>
            {(isConfigured || provider.keyPreview) && <button className="secondary" onClick={() => onRemoveProvider(provider.id)} disabled={isBusy} type="button"><Trash2 size={15} />Desconectar</button>}
          </div>
        </article>
      })}
    </div>

    {activeProvider && <div className="integration-dialog-backdrop" role="presentation"><div className="integration-dialog" role="dialog" aria-modal="true" aria-label={`Configurar ${activeProvider.name}`}>
      <div className="integration-dialog-head"><div><span className="eyebrow">CONEXÃO</span><h3>Conectar {activeProvider.name}</h3><p>Cole a chave de acesso. Ela será enviada diretamente para o servidor.</p></div><button className="icon-button" onClick={closeDialog} type="button" aria-label="Fechar"><X size={18} /></button></div>
      <label className="integration-field"><span>Chave de acesso</span><input value={draftKey} onChange={event => setDraftKey(event.target.value)} placeholder="Cole sua chave aqui" type="password" autoComplete="off" /></label>
      {draftError && <div className="integration-error-inline"><CircleAlert size={15} /><span>{draftError}</span></div>}
      <div className="integration-dialog-status"><Settings size={16} /><span>{activeProvider.status === providerStatuses.configuring && 'Salvando conexão...'}{activeProvider.status === providerStatuses.testing && 'Testando conexão...'}{activeProvider.status === providerStatuses.connected && 'Conexão validada.'}{activeProvider.status === providerStatuses.error && (activeProvider.errorMessage || 'Revise a conexão.')}{activeProvider.status === providerStatuses.notConfigured && 'Nenhuma conexão configurada.'}</span></div>
      <div className="integration-dialog-actions"><button className="secondary" onClick={closeDialog} disabled={activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing} type="button">Cancelar</button><button className="primary" onClick={handleSave} disabled={activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing} type="button">{(activeProvider.status === providerStatuses.configuring || activeProvider.status === providerStatuses.testing) ? <><LoaderCircle className="spin" size={15} /> Salvando...</> : <><Check size={15} /> Conectar e testar</>}</button></div>
    </div></div>}
  </>
}
