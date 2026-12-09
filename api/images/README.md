# Geração de imagens / Image generation

## Português (Brasil)
Handler HTTP de geração de imagens. Recebe a solicitação da interface/API, valida os dados de entrada e encaminha o fluxo ao serviço/provedor de imagem apropriado.

Mantenha validação de payload, limites de tamanho/custo, tratamento de falhas e autenticação no servidor. Nunca exponha chaves de provedores ou respostas internas sensíveis ao cliente.

## English
HTTP handler for image generation. It receives requests from the UI/API, validates inputs, and forwards the workflow to the appropriate image service/provider.

Preserve payload validation, size/cost limits, error handling, and server-side authorization. Never expose provider keys or sensitive internal responses to the client.
