# AI Cost Center

O Cost Center registra o uso real dos providers de IA sem armazenar API keys.

Cada chamada Gemini bem-sucedida registra provider, tarefa, modelo, tokens e se houve Google Search. A estimativa usa as tarifas configuradas nas variáveis de ambiente; com tarifa zero, o registro continua existindo, mas o custo estimado permanece zero.

Variáveis opcionais:

- `GEMINI_INPUT_COST_PER_MILLION`
- `GEMINI_OUTPUT_COST_PER_MILLION`
- `OPENAI_INPUT_COST_PER_MILLION`
- `OPENAI_OUTPUT_COST_PER_MILLION`
- `AI_MAX_ESTIMATED_COST_PER_REQUEST`

O objetivo é permitir medir custo antes de ativar limites ou créditos internos.
