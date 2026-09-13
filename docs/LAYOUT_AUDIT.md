# Auditoria de layout

## Objetivo
Consolidar a última camada visual sem mudar a identidade do Achados em 1 Min.

## Cobertura
- Desktop: conteúdo centralizado, grids, cards, cabeçalhos e diálogos.
- Tablet: transição da sidebar, grids e formulários.
- Mobile: 320px a 720px, sem overflow horizontal, ações empilhadas e diálogos em formato de sheet.
- Imagens e vídeos: largura limitada ao container e `object-fit` previsível.
- Acessibilidade visual: `focus-visible`, controles com altura consistente e respeito a `prefers-reduced-motion`.
- Conteúdo técnico: tabelas, `pre` e textos longos com overflow controlado.

## Observação
A aplicação possui camadas CSS históricas. `layout-audit.css` foi colocado por último no carregamento para estabelecer regras finais previsíveis sem remover estilos legados de uma vez. A próxima etapa recomendada é uma limpeza incremental dos arquivos antigos após validação visual em dispositivos reais.
