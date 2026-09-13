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

import ReactDOM from 'react-dom/client'
import App from './AppV04'
import AppAccessGate from './components/AppAccessGate'
import ProjectCommandCenter from './components/ProjectCommandCenter'
import EasyStart from './components/EasyStart'
import EasyModeCoach from './components/EasyModeCoach'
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
import './ui-final-polish.css'
import './auth.css'
import './ai-copilot.css'
import './cost-center.css'
import './credit-center.css'
import './mobile-responsive.css'
import './mobile-layout-fixes.css'
import './mobile-layout-fixes-v2.css'
import './mobile-cost-results.css'
import './easy-start.css'
import './easy-mode-coach.css'
import './discovery-layer-fix.css'

installApiAuthInterceptor()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProjectCommandCenter>
      <AppAccessGate>
        <AppErrorBoundary>
          <App />
          <EasyStart />
          <EasyModeCoach />
        </AppErrorBoundary>
      </AppAccessGate>
    </ProjectCommandCenter>
  </React.StrictMode>,
)
