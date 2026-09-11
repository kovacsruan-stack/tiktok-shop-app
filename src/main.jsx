import React from 'react'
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
      <App />
    </AppAccessGate>
  </React.StrictMode>,
)
