export const contentTemplates = [
  { id: 'product-photo', label: 'Foto de produto', objective: 'Vender', format: '1:1', description: 'Apresentação comercial limpa e focada no produto.' },
  { id: 'story', label: 'Instagram Story', objective: 'Vender', format: '9:16', description: 'Conteúdo vertical rápido para descoberta e conversão.' },
  { id: 'reel', label: 'Reel', objective: 'Viralizar', format: '9:16', description: 'Vídeo vertical com gancho forte e ritmo de retenção.' },
  { id: 'ad', label: 'Anúncio', objective: 'Vender', format: '9:16', description: 'Criativo direto para campanha e teste de oferta.' },
  { id: 'lifestyle', label: 'Lifestyle', objective: 'Explicar', format: '4:5', description: 'Produto inserido em contexto de uso natural.' },
  { id: 'fitness', label: 'Fitness', objective: 'Vender', format: '9:16', description: 'Direção visual orientada a treino e performance.' },
  { id: 'food', label: 'Alimentação', objective: 'Vender', format: '4:5', description: 'Apresentação visual de alimento ou receita.' },
  { id: 'gym', label: 'Academia', objective: 'Vender', format: '9:16', description: 'Criativo para ambiente de academia e atividade física.' },
]

export function getContentTemplate(id) {
  return contentTemplates.find(template => template.id === id) || null
}
