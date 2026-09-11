# AI Providers

## OpenAI Images

- Provider: OpenAI Images.
- Model padrão: `gpt-image-2`.
- Chave: somente backend via `OPENAI_API_KEY` ou pelo cofre criptografado de providers.
- Mock: disponível somente para desenvolvimento/testes quando `IMAGE_PROVIDER=mock`.
- Em produção, o frontend não deve transformar falha do provider em imagem mock.

## Video

O código atual usa o adapter de vídeo configurado para Google Gemini com `gemini-omni-1.1-flash`, incluindo tarefas de vídeo, resposta síncrona/assíncrona e edição por interação anterior. O último teste real registrado foi bloqueado por HTTP 429/quota.

Veo `veo-3.1-generate-preview` não está implementado neste checkout. Não trocar o model id sem adapter e contrato compatíveis.

## Operação no Render

As chaves usadas pelo painel de Configurações são armazenadas pelo backend em um arquivo criptografado com `PROVIDER_SECRET_KEY`. O serviço atual está no plano Free e não possui disco persistente configurado; portanto, esse armazenamento local não deve ser tratado como persistência permanente. Para produção, preferir variáveis de ambiente ou adicionar armazenamento persistente antes de depender do cofre local.
