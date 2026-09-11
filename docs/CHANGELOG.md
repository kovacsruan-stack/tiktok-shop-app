# Changelog

## V0.9

- Test runner Vitest adicionado.
- Testes determinísticos para pipeline criativo e contrato de vídeo.
- Tratamento estruturado de erros do provider de vídeo, incluindo quota 429.
- Documentação de estado, arquitetura, fluxo, segurança, decisões e handoff.
- Estado Gemini/Veo explicitamente separado: Gemini preparado; Veo não implementado neste checkout.
- Nenhuma chamada externa realizada durante a consolidação.

## 2026-09-11 — Navegação

- Restaurada a aba **Modelos** na navegação principal.
- A biblioteca de modelos continua sendo a tela responsável por criar, editar, ativar/desativar, excluir e selecionar modelos visuais.
- A aba **IA e custos** permanece separada e não substitui a biblioteca de modelos.
- A remoção da aba Modelos durante a simplificação foi considerada indevida. A simplificação deve retirar somente redundâncias, não funcionalidades do fluxo de criação.

**Commit da correção:** `65f833ac43a57eaac3084562cbc5f871da979d89`.

## 2026-09-11 — Interface e custos

- Carteira de créditos reorganizada para leitura rápida, com saldo disponível, valor de referência e recarga em área própria.
- Indicadores de custo renomeados para deixar claro que são estimativas e limites internos, não saldo financeiro real dos providers.
- Área de faturamento externo reduzida a links de referência para OpenAI e Google.
- Textos técnicos da central de custos simplificados para usuários leigos.
