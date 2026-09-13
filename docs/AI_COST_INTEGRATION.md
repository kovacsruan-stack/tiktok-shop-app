# Integração do AI Cost Center

A telemetria de custo é integrada ao provider Gemini.

Chamadas bem-sucedidas ao `geminiGenerate` registram automaticamente provider, tarefa, modelo, tokens e uso de pesquisa Web.

A camada de custo não altera a resposta da IA e não recebe API keys. Tarifas são opcionais e configuradas por ambiente.

A integração com OpenAI permanece preparada no Cost Center e deve ser aplicada ao executor central do próximo ciclo de Router.