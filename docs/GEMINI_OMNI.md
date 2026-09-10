# Gemini Omni

Modelo: `gemini-omni-1.1-flash`.

Endpoint server-side: `POST /v1beta/interactions` com `input`, `generation_config.video_config.task` e `response_format`. O app suporta `image_to_video`, `edit`, `reference_to_video`, `text_to_video` e `extend` na validacao de task.

A resposta pode ser sincrona em `output_video.data` ou assincrona com `interactionId`; o cliente consulta status somente no segundo caso. Edicoes usam `previous_interaction_id`. O ultimo teste real retornou HTTP 429 por quota/rate limit; V1 e V2 continuam nao validados end-to-end.
