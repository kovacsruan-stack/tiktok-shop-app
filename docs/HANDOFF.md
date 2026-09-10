# Handoff V0.9

Ponto de entrada para continuidade: [PROJECT_STATE.md](PROJECT_STATE.md).

Branch: `radar-discovery`. O fluxo ativo monta `src/AppV04.jsx`. O projeto tem Radar, Product Domain, Creative Intelligence, Creative Director, Creative/ Campaign Scores, Quality Gate, Prompt Engine, Storyboard, OpenAI Images, provider de vídeo Gemini preparado, Campaign Builder, Learning Engine e Content Library.

OpenAI Images está preparado no backend e foi validado anteriormente. O provider de vídeo real não está validado: o último teste externo respondeu HTTP 429. V1/V2 reais não foram validados.

A instrução que chama o modelo de `veo-3.1-generate-preview` diverge do código commitado, que usa Gemini Interactions e `gemini-omni-1.1-flash`. Não trocar apenas o nome do modelo. Para Veo, criar adapter/contrato próprio após confirmação documental.

Não ler, imprimir ou registrar valores de `.env`. As chaves foram consideradas comprometidas por incidente anterior de terminal e devem ser rotacionadas.

## NEXT ACTION

Resolver a decisão de provider de vídeo: validar quota Gemini ou especificar e implementar um adapter Veo separado.
