import { useMemo, useState } from 'react'
import {
  BarChart3,
  Bot,
  ChevronRight,
  CircleDollarSign,
  Eye,
  FlaskConical,
  Home,
  Image,
  Menu,
  Package,
  Play,
  Search,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Video,
  X,
  Zap,
} from 'lucide-react'
import { formats, modelBase, products } from './data/mockData'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'radar', label: 'Radar', icon: TrendingUp },
  { id: 'campanhas', label: 'Campanhas', icon: Target },
  { id: 'criativos', label: 'Criativos', icon: Sparkles },
  { id: 'modelos', label: 'Modelos', icon: UserRound },
  { id: 'resultados', label: 'Resultados', icon: BarChart3 },
]

const scoreItems = [
  ['Viral', 'viral'],
  ['Vídeo IA', 'aiVideo'],
  ['Demo', 'demo'],
  ['Comercial', 'commercial'],
  ['Oportunidade', 'opportunity'],
]

function Score({ value, label }) {
  return (
    <div className="score-row">
      <span>{label}</span>
      <div className="score-track"><i style={{ width: `${value}%` }} /></div>
      <strong>{value}</strong>
    </div>
  )
}

function ProductCard({ product, onSelect }) {
  return (
    <button className="product-card" onClick={() => onSelect(product)}>
      <div className="product-thumb"><Package size={30} /></div>
      <div className="product-card-body">
        <div className="card-top"><span className="pill">{product.category}</span><span className="trend">{product.trend}</span></div>
        <h3>{product.name}</h3>
        <p>{product.reason}</p>
        <div className="score-list">
          {scoreItems.slice(0, 3).map(([label, key]) => <Score key={key} label={label} value={product[key]} />)}
        </div>
        <div className="card-footer"><span className="status">{product.status}</span><ChevronRight size={18} /></div>
      </div>
    </button>
  )
}

function Dashboard({ onSelectProduct, setPage }) {
  const topProducts = [...products].sort((a, b) => b.opportunity - a.opportunity).slice(0, 3)
  return (
    <div className="page">
      <header className="page-header">
        <div><span className="eyebrow">ACHADOS EM 1 MIN</span><h1>Bom dia, Ruan 👋</h1><p>Seu radar encontrou oportunidades para hoje.</p></div>
        <button className="primary" onClick={() => setPage('radar')}><Zap size={17} /> Ver radar</button>
      </header>

      <section className="stats-grid">
        <div className="stat"><TrendingUp /><span>Oportunidades</span><strong>24</strong><small>+18% esta semana</small></div>
        <div className="stat"><Sparkles /><span>Prontas para IA</span><strong>17</strong><small>71% do radar</small></div>
        <div className="stat"><Video /><span>Campanhas</span><strong>08</strong><small>03 em produção</small></div>
        <div className="stat"><BarChart3 /><span>Taxa de acerto</span><strong>74%</strong><small>últimos 30 dias</small></div>
      </section>

      <section className="section-head"><div><h2>Oportunidades de hoje</h2><p>Produtos priorizados pelo potencial de conteúdo e negócio.</p></div><button className="text-button" onClick={() => setPage('radar')}>Ver todas <ChevronRight size={16} /></button></section>
      <div className="product-grid">{topProducts.map(product => <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />)}</div>

      <section className="insight"><div className="insight-icon"><Bot /></div><div><span className="eyebrow">RECOMENDAÇÃO DA IA</span><h2>Comece pelo mini aspirador</h2><p>Ele combina alta velocidade de tendência, demonstração visual clara e ótima compatibilidade com vídeo gerado por IA.</p></div><button className="secondary" onClick={() => onSelectProduct(topProducts[0])}>Criar campanha <ChevronRight size={16} /></button></section>
    </div>
  )
}

function Radar({ onSelectProduct }) {
  const [filter, setFilter] = useState('Todos')
  const filtered = filter === 'Todos' ? products : products.filter(p => p.category === filter)
  return <div className="page">
    <header className="page-header"><div><span className="eyebrow">RADAR</span><h1>Oportunidades</h1><p>Veja o que merece sua atenção e por quê.</p></div><div className="search"><Search size={17} /><input placeholder="Buscar produto..." /></div></header>
    <div className="filter-row">{['Todos', 'Casa', 'Tecnologia', 'Lifestyle'].map(item => <button key={item} className={filter === item ? 'filter active' : 'filter'} onClick={() => setFilter(item)}>{item}</button>)}</div>
    <div className="radar-note"><Bot size={18} /><div><strong>A IA prioriza, você decide.</strong><span>Os valores desta versão são dados simulados para validar a experiência.</span></div></div>
    <div className="product-grid">{filtered.map(product => <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />)}</div>
  </div>
}

function Campaigns({ selectedProduct, setPage }) {
  const product = selectedProduct || products[0]
  return <div className="page">
    <header className="page-header"><div><span className="eyebrow">CAMPANHA</span><h1>{product.name}</h1><p>A IA monta o plano. Você aprova cada etapa.</p></div><span className="mock-badge">V0.1 • SIMULAÇÃO</span></header>
    <div className="workflow">
      {[
        ['01', 'Produto', 'Definido', Package],
        ['02', 'Formato', 'Escolher', Video],
        ['03', 'Imagens', 'Gerar', Image],
        ['04', 'Storyboard', 'Montar', Target],
        ['05', 'Vídeo', 'Preparar', Play],
      ].map(([number, title, status, Icon], index) => <div className={`workflow-step ${index === 0 ? 'done' : ''}`} key={number}><span>{number}</span><Icon /><strong>{title}</strong><small>{status}</small></div>)}
    </div>
    <section className="campaign-layout"><div className="panel"><div className="panel-heading"><div><span className="eyebrow">DIRETOR CRIATIVO</span><h2>Plano recomendado</h2></div><Sparkles /></div><div className="recommend"><div className="recommend-icon"><Bot /></div><div><strong>Uso real + narração</strong><p>Mostrar o produto resolvendo um problema cotidiano. A pessoa aparece, mas não precisa falar.</p></div></div><div className="format-grid">{formats.slice(0, 4).map(format => <button key={format.id} className="format-card"><span>{format.name}</span><small>{format.description}</small></button>)}</div><button className="primary full" onClick={() => setPage('criativos')}><Sparkles size={17} /> Gerar conceito visual</button></div><div className="panel model-panel"><div className="panel-heading"><div><span className="eyebrow">MODELO BASE</span><h2>{modelBase.name}</h2></div><UserRound /></div><div className="model-placeholder"><UserRound size={52} /><span>Referência aprovada</span></div><ul>{modelBase.rules.map(rule => <li key={rule}>✓ {rule}</li>)}</ul></div></section>
  </div>
}

function Creatives({ selectedProduct }) {
  const product = selectedProduct || products[0]
  const shots = ['Uso real', 'POV', 'Detalhe do produto', 'Close + benefício']
  return <div className="page"><header className="page-header"><div><span className="eyebrow">CRIATIVOS</span><h1>Conceito visual</h1><p>{product.name} • 4 cenas sugeridas pela IA.</p></div><button className="primary"><Image size={17} /> Gerar variações</button></header><div className="creative-banner"><Bot size={22} /><div><strong>Direção automática</strong><span>Identidade do modelo preservada. Pose, roupa e enquadramento podem variar.</span></div></div><div className="creative-grid">{shots.map((shot, i) => <div className="creative-card" key={shot}><div className="creative-placeholder"><Sparkles size={32} /><span>Imagem {i + 1}</span></div><div><strong>{shot}</strong><small>9:16 • pronta para aprovação</small></div><button className="secondary">Aprovar</button></div>)}</div></div>
}

function Models() { return <div className="page"><header className="page-header"><div><span className="eyebrow">MODELOS</span><h1>Modelo Base</h1><p>Uma identidade visual consistente para suas campanhas.</p></div><button className="primary"><UserRound size={17} /> Novo modelo</button></header><div className="model-card-large"><div className="model-placeholder"><UserRound size={64} /></div><div><span className="eyebrow">ATIVO</span><h2>{modelBase.name}</h2><p>{modelBase.description}</p><div className="tag-row">{modelBase.rules.map(rule => <span key={rule}>{rule}</span>)}</div></div></div></div> }

function Results() { return <div className="page"><header className="page-header"><div><span className="eyebrow">RESULTADOS</span><h1>Aprendizado</h1><p>O sistema registra o que funciona para melhorar os próximos testes.</p></div></header><div className="stats-grid"><div className="stat"><Eye /><span>Visualizações</span><strong>128k</strong><small>+32% vs. período anterior</small></div><div className="stat"><Target /><span>Experimentos</span><strong>21</strong><small>06 vencedores</small></div><div className="stat"><FlaskConical /><span>Aprendizados</span><strong>14</strong><small>hipóteses registradas</small></div><div className="stat"><CircleDollarSign /><span>Investimento</span><strong>R$ 420</strong><small>dados simulados</small></div></div><section className="panel learning"><div className="panel-heading"><div><span className="eyebrow">DNA DOS VENCEDORES</span><h2>Padrões encontrados</h2></div><BarChart3 /></div>{['Hook nos primeiros segundos', 'Produto aparece antes do meio do vídeo', 'Uso real supera apresentação estática', 'Narração curta + legenda aumenta clareza'].map((item, i) => <div className="learning-row" key={item}><span>0{i + 1}</span><strong>{item}</strong><small>Hipótese #{i + 1}</small></div>)}</section></div> }

function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const current = useMemo(() => navItems.find(item => item.id === page), [page])
  const goTo = next => { setPage(next); setMenuOpen(false) }
  const selectProduct = product => { setSelectedProduct(product); setPage('campanhas') }
  const content = page === 'dashboard' ? <Dashboard onSelectProduct={selectProduct} setPage={goTo} /> : page === 'radar' ? <Radar onSelectProduct={selectProduct} /> : page === 'campanhas' ? <Campaigns selectedProduct={selectedProduct} setPage={goTo} /> : page === 'criativos' ? <Creatives selectedProduct={selectedProduct} /> : page === 'modelos' ? <Models /> : <Results />

  return <div className="app-shell">
    <aside className={menuOpen ? 'sidebar open' : 'sidebar'}><div className="brand"><div className="brand-mark">A</div><div><strong>Achados</strong><span>em 1 Min</span></div><button className="close-menu" onClick={() => setMenuOpen(false)}><X /></button></div><nav>{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'nav-item active' : 'nav-item'} onClick={() => goTo(id)}><Icon size={19} /><span>{label}</span></button>)}</nav><div className="sidebar-bottom"><button className="nav-item"><Settings size={19} /><span>Configurações</span></button><div className="user-chip"><div>R</div><span><strong>Ruan</strong><small>Creator</small></span></div></div></aside>
    {menuOpen && <button className="overlay" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
    <main><div className="mobile-top"><button onClick={() => setMenuOpen(true)}><Menu /></button><strong>{current?.label}</strong><div className="mobile-mark">A</div></div>{content}</main>
    <nav className="bottom-nav">{navItems.slice(0, 5).map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'active' : ''} onClick={() => goTo(id)}><Icon size={18} /><span>{label}</span></button>)}</nav>
  </div>
}

export default App
