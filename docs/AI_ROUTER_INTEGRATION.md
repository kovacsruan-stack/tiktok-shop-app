# AI Router Integration

A aplicação usa o `aiRouter` como camada de decisão de provider para fluxos de IA.

## Política atual

- `productResearch`: Gemini primeiro, OpenAI como fallback.
- `creative`: Gemini/OpenAI conforme o fluxo; endpoints de plano criativo continuam compatíveis com OpenAI.
- `quality`, `copilot` e tarefas de maior complexidade: OpenAI quando disponível.
- Providers são considerados disponíveis a partir das credenciais recuperadas pelo armazenamento seguro, não apenas por `process.env`.

## Telemetria

Chamadas OpenAI registradas pelo `aiBrain` entram no Cost Center. O armazenamento mantém até 5.000 registros e tenta persistir em `AI_COST_DATA_PATH` (padrão `.data/ai-usage.json`). A persistência é best-effort para não interromper requisições de IA.

## Limitação de infraestrutura

No Render Free, o filesystem local pode ser efêmero. Para retenção de custos entre deploys/restarts, configure `AI_COST_DATA_PATH` em um volume persistente ou migre o armazenamento para Redis/Valkey.
