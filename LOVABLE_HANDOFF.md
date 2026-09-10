# Achados em 1 Min — Lovable Handoff

## Objetivo
Continuar o desenvolvimento do projeto `Achados em 1 Min` na Lovable a partir deste repositório, preservando a experiência V0.1 e evoluindo para um produto funcional.

## Estado atual
- React + Vite + JavaScript/JSX
- Interface responsiva mobile-first
- PWA manifest já existente
- Dados atualmente simulados em `src/data/mockData.js`
- Navegação e fluxo principal em `src/App.jsx`
- Design system em `src/styles.css`
- Nenhuma integração externa deve ser adicionada automaticamente nesta etapa

## Princípio do produto
**IA trabalha. Usuário aprova.**

O sistema deve reduzir decisões manuais e apresentar recomendações claras, mas o usuário continua aprovando produtos, conceitos, imagens, cenas e publicação.

## Fluxo principal
Radar → análise do produto → Diretor Criativo → Modelo Base → geração de imagens → aprovação → storyboard → geração de vídeo → áudio/narração → descrição/CTA/hashtags → resultados → aprendizado.

## Navegação
1. Dashboard
2. Radar
3. Campanhas
4. Criativos
5. Modelos
6. Resultados
7. Configurações

## Radar
Cada produto deverá futuramente possuir:
- Viral Score
- AI Video Score
- Content/Demo Score
- Commercial Score
- Production Cost
- Opportunity Score
- Saturation Score
- Trend velocity
- explicação da recomendação

Categorias de decisão:
- Produzir agora
- Testar
- Observar
- Ignorar

Importante: enquanto não existir fonte de dados real, deixar explícito que os valores são simulados.

## Diretor Criativo
A IA deverá recomendar automaticamente:
- formato
- duração
- número de cenas
- presença ou ausência de fala
- narração
- enquadramento
- ambiente
- ação
- CTA

O usuário deve poder aceitar ou alterar a recomendação.

## Formatos iniciais
- POV
- Movimento
- Uso real
- Unboxing
- Zoom/detalhe

## Modelo Base
A identidade do modelo virtual deve permanecer consistente.
A IA pode variar:
- pose
- roupa
- enquadramento
- ambiente
- iluminação
- expressão

Não alterar automaticamente a identidade base.

## Imagens
A futura integração de imagens deverá ser feita por adapter/provider, nunca diretamente dentro dos componentes de UI.

Exemplo conceitual:
`ImageProvider.generate(prompt, references, options)`

O sistema deve gerar candidatos, permitir aprovação e somente considerar imagens aprovadas para a etapa seguinte.

## Vídeo
A futura integração de vídeo também deve usar adapter/provider.

Exemplo conceitual:
`VideoProvider.generate(storyboard, references, options)`

Não implementar uma integração real sem decisão explícita do produto.

## Áudio
Estratégia inicial:
- padrão: modelo sem falar + narração adicionada posteriormente
- fala do modelo: opção secundária para testes

## Copy
Cada campanha deverá futuramente gerar:
- hook
- roteiro
- narração
- falas, quando aplicável
- textos na tela
- texto de capa
- descrição TikTok
- 2–3 variações de descrição
- CTA
- hashtags

## Analytics e aprendizado
Futuramente registrar:
- visualizações
- retenção/watch time
- curtidas
- comentários
- compartilhamentos
- seguidores gerados
- cliques/conversões quando disponíveis
- produto
- hook
- formato
- modelo
- áudio
- duração
- cenas
- CTA

Objetivo: descobrir o “DNA dos vencedores” e gerar novas hipóteses de teste.

## UX
- Mobile-first real
- Desktop com sidebar
- Mobile com navegação inferior
- PWA instalável
- Visual premium, simples e rápido
- Poucos campos manuais
- Preferir recomendações + aprovação
- Não transformar o produto em um painel excessivamente complexo

## Backend futuro
Quando for decidido sair do mock data:
- considerar Supabase para banco, autenticação e storage
- separar UI, estado, serviços e providers
- manter integrações externas atrás de adapters
- usar variáveis de ambiente para credenciais
- nunca colocar API keys no frontend

## Primeira evolução na Lovable
Antes de adicionar IA real:
1. Preservar o layout atual.
2. Transformar busca do Radar em funcional.
3. Tornar filtros persistentes durante a sessão.
4. Tornar seleção de formato funcional.
5. Tornar aprovação/rejeição de criativos funcional.
6. Criar estado de campanha por etapas.
7. Criar storyboard interativo mockado.
8. Criar tela de revisão final.
9. Melhorar estados vazios, loading e feedback de ações.
10. Manter todos os dados simulados claramente identificados.

## Regras importantes
- Não remover funcionalidades existentes sem necessidade.
- Não trocar o stack sem motivo.
- Não conectar APIs externas automaticamente.
- Não inventar dados de mercado como se fossem reais.
- Não expor segredos.
- Rodar lint/build após alterações importantes.
- Manter o código modular para futuras integrações.

## Resultado esperado da próxima fase
Um V0.2 funcional, ainda sem APIs externas, no qual seja possível selecionar um produto, criar uma campanha, escolher formato, revisar conceitos, aprovar criativos, montar storyboard e chegar a uma tela de revisão final.
