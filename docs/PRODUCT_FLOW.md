# Product Flow V0.9

Radar -> produto selecionado -> análise -> Opportunity Score -> Creative DNA -> Creative Director -> estratégia aprovada -> Creative Score/Campaign Score/Quality Gate -> conceito aprovado -> imagem -> aprovação -> storyboard aprovado -> Video Provider -> aprovação -> copy -> campanha -> aprendizado.

Produto não selecionado bloqueia a campanha. Não usar `selectedProduct || products[0]`. O fluxo ativo em `AppV04` já retorna estado de produto obrigatório; `App.jsx` é legado e contém fallback a ser removido antes de reuso.

O storyboard guarda ordem, objetivo, ação, visual, câmera, movimento, iluminação, ambiente, texto e prompt.
