# Radar Discovery

## Fluxo

`fontes -> candidatos -> normalização -> análise -> Opportunity Score -> ranking -> aprovação`

## Fontes

- `mock`: catálogo de demonstração para desenvolvimento.
- `manual`: reservado para importações explícitas.
- `tiktok-creative-center`: adapter preparado, mas desativado até existir uma fonte pública tecnicamente disponível.

O sistema não inventa dados externos. Quando uma fonte não está disponível, ela permanece desativada ou retorna um estado explícito de indisponibilidade.

## Opportunity Score

O score combina:

- tendência/viral: 22%
- compatibilidade com vídeo IA: 20%
- demonstração: 18%
- potencial comercial: 18%
- custo de produção: 10%
- saturação inversa: 12%

Faixas:

- 82–100: Produzir agora
- 68–81: Testar
- 52–67: Observar
- 0–51: Ignorar

## Segurança de providers

Chaves de API permanecem no servidor. O frontend chama endpoints internos e não recebe a chave do provider.

A geração de imagens usa `OPENAI_IMAGE_MODEL`, com `gpt-image-2.5-sunburst` como padrão atual.
