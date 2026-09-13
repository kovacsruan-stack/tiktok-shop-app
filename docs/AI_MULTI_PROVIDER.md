# Arquitetura multi-provider de IA

O app passa a separar provider, roteamento, custo, memória e aprendizado.

## Camadas
- `server/geminiProvider.js`: integração Gemini e grounding.
- `server/aiRouter.js`: escolha de provider e fallback.
- `server/aiCostCenter.js`: normalização de uso e estimativa de custo.
- `server/aiMemory.js`: contexto persistível e atualização por chave.
- `server/aiCredits.js`: limite interno de consumo.
- `server/aiLearning.js`: registro e resumo de resultados.

As camadas são independentes para permitir migração gradual das tarefas existentes sem quebrar o fluxo atual.
