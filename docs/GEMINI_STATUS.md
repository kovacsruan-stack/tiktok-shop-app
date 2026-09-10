# Gemini/Video Status

Status V0.9: **PREPARADO, NÃO VALIDADO END-TO-END**.

Modelo implementado no checkout: `gemini-omni-1.1-flash`. O handler suporta `text_to_video`, `image_to_video`, `reference_to_video`, `edit` e `extend`, valida payload, trata 429/auth/timeout, reconhece `output_video.data` e pode consultar `interactionId`.

O último teste real respondeu HTTP 429 por quota/rate limit. Não tentar contornar quota por código.

Veo `veo-3.1-generate-preview` é uma solicitação divergente do contrato presente; está documentado como não implementado, não como funcionando.
