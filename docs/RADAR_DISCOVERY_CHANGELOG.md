# Changelog Radar Discovery

## Etapa video e pipeline

- Provider de video alinhado ao Gemini Omni 1.1 Flash.
- Interactions API adicionada com tarefas `text_to_video`, `image_to_video`, `reference_to_video`, `edit` e `extend`.
- Polling com timeout, estados `GENERATING`, `COMPLETED` e `FAILED`.
- Edicao iterativa por `previous_interaction_id`.
- Versoes de video preservadas no estado do workspace.
- Validacoes de prompt, imagem, MIME, task, proporcao e resolucao.
- Modo mock mantido e identificado na interface.
