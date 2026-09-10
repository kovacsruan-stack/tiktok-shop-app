import { analyzeOpportunity } from './opportunityScore'

const rawProducts = [
  {
    id: 'mini-aspirador',
    name: 'Mini aspirador portátil',
    category: 'Casa',
    trend: '+84%',
    viral: 91,
    aiVideo: 96,
    demo: 94,
    commercial: 88,
    cost: 22,
    saturation: 41,
    opportunity: 93,
    status: 'Produzir agora',
    reason: 'Demonstração visual imediata, várias cenas simples e benefício fácil de entender.',
  },
  {
    id: 'organizador-cabos',
    name: 'Organizador magnético de cabos',
    category: 'Tecnologia',
    trend: '+61%',
    viral: 78,
    aiVideo: 92,
    demo: 86,
    commercial: 82,
    cost: 18,
    saturation: 35,
    opportunity: 87,
    status: 'Testar',
    reason: 'Produto simples de animar e ótimo para conteúdo de antes/depois.',
  },
  {
    id: 'luz-sensor',
    name: 'Luz LED com sensor',
    category: 'Casa',
    trend: '+48%',
    viral: 73,
    aiVideo: 89,
    demo: 91,
    commercial: 79,
    cost: 25,
    saturation: 52,
    opportunity: 76,
    status: 'Testar',
    reason: 'Tem transformação visual forte, mas a concorrência já é maior.',
  },
  {
    id: 'garrafa-termica',
    name: 'Garrafa térmica inteligente',
    category: 'Lifestyle',
    trend: '+29%',
    viral: 65,
    aiVideo: 80,
    demo: 70,
    commercial: 84,
    cost: 31,
    saturation: 63,
    opportunity: 68,
    status: 'Observar',
    reason: 'Boa oportunidade comercial, porém com menor velocidade de tendência.',
  },
]

export const products = rawProducts.map(analyzeOpportunity)

export const formats = [
  { id: 'pov', name: 'POV', description: 'Primeira pessoa, produto em ação', icon: 'Eye' },
  { id: 'movimento', name: 'Movimento', description: 'Câmera e produto com ritmo', icon: 'Move3D' },
  { id: 'uso-real', name: 'Uso real', description: 'Pessoa usando o produto naturalmente', icon: 'UserRound' },
  { id: 'unboxing', name: 'Unboxing', description: 'Abrir, revelar e testar', icon: 'PackageOpen' },
  { id: 'zoom', name: 'Zoom', description: 'Aproximação para destacar detalhes', icon: 'ZoomIn' },
]

export const modelBase = {
  name: 'Modelo Base 01',
  description: 'Modelo virtual principal para as campanhas',
  rules: ['Identidade consistente', 'Variação de pose', 'Variação de roupa', 'Variação de enquadramento'],
}
