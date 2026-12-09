# Handlers da API / API handlers

## Português (Brasil)
Diretório de handlers HTTP organizados por recurso. A árvore atual separa:
- `images/`: operações relacionadas a imagens;
- `product/`: operações de produtos e importação;
- `video/`: operações relacionadas a vídeo.

A aplicação também possui serviços de servidor em `server/`. Preserve os contratos entre handlers, serviços, provedores e frontend; não duplique lógica de negócio sem necessidade. Valide entrada, autenticação/autorização e limites de custo antes de chamar provedores externos.

## English
HTTP handlers organized by resource. The current tree separates:
- `images/`: image-related operations;
- `product/`: product and import operations;
- `video/`: video-related operations.

The application also contains server services under `server/`. Preserve contracts between handlers, services, providers, and frontend; avoid duplicating business logic. Validate inputs, authorization, and cost limits before calling external providers.
