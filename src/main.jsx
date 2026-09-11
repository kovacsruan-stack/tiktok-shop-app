import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './AppV04'
import ProductManager from './components/ProductManager'
import ProductRadarAI from './components/ProductRadarAI'
import './styles.css'
import './v02.css'
import './director.css'
import './visual.css'
import './product-manager.css'
import './product-radar-ai.css'
import './settings-cleanup.css'
import './ui-polish.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <ProductManager />
    <ProductRadarAI />
  </React.StrictMode>,
)
