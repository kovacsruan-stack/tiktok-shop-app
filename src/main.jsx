import React from 'react'

class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error('Achados em 1 Min render error:', error) }
  render() {
    if (!this.state.error) return this.props.children
    return <main className="app-error-boundary"><div><span className="eyebrow">RECUPERAÇÃO</span><h1>Essa etapa encontrou um erro</h1><p>Seu projeto continua salvo. Recarregue esta etapa para continuar.</p><button className="primary" type="button" onClick={() => window.location.reload()}>Recarregar</button></div></main>
  }
}

class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error('Achados em 1 Min render error:', error) }
  render() {
    if (!this.state.error) return this.props.children
    return <main className="app-error-boundary"><div><span className="eyebrow">RECUPERAÇÃO</span><h1>Essa etapa encontrou um erro</h1><p>Seu projeto continua salvo. Recarregue esta etapa para continuar.</p><button className="primary" type="button" onClick={() => window.location.reload()}>Recarregar</button></div></main>
  }
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    console.error('Achados em 1 Min render error:', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return <main className="app-error-boundary"><div><span className="eyebrow">RECUPERAÇÃO</span><h1>Essa etapa encontrou um erro</h1><p>Seu projeto continua salvo. Volte para Produtos ou recarregue esta etapa para continuar.</p><button className="primary" type="button" onClick={() => window.location.reload()}>Recarregar</button></div></main>
  }
}
import ReactDOM from 'react-dom/client'
import App from './AppV04'
import AppAccessGate from './components/AppAccessGate'
import { installApiAuthInterceptor } from './services/apiAuth'
import './styles.css'
import './v02.css'
import './director.css'
import './visual.css'
import './product-manager.css'
import './product-manager-overrides.css'
import './product-radar-ai.css'
import './settings-cleanup.css'
import './ui-polish.css'
import './auth.css'

installApiAuthInterceptor()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppAccessGate>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </AppAccessGate>
  </React.StrictMode>,
)
