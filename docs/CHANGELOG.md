# Changelog

## V0.9

- Test runner Vitest adicionado.
- Testes determinísticos para pipeline criativo e contrato de vídeo.
- Tratamento estruturado de erros do provider de vídeo, incluindo quota 429.
- Documentação de estado, arquitetura, fluxo, segurança, decisões e handoff.
- Estado Gemini/Veo explicitamente separado: Gemini preparado; Veo não implementado neste checkout.
- Nenhuma chamada externa realizada durante a consolidação.

## 2026-09-11 — Correção de layout mobile

- Reforçada a responsividade até `1100px` para cobrir navegadores/dispositivos que expõem uma viewport de layout maior que a largura física.
- Corrigido explicitamente o `margin-left` global de `main` na tela de acesso, que podia deslocar o cartão protegido para fora da viewport.
- Garantido `width: 100vw` e limite de largura no `access-gate`.
- Mantidos os breakpoints específicos para dashboard, produtos, modelos, configurações, filtros e diálogos.
- Removido o risco de overflow horizontal involuntário no shell mobile.

## 2026-09-11 — Responsividade mobile

- Corrigido o conflito entre o seletor global `main` e a tela de acesso, que aplicava `margin-left: 238px` no mobile e deslocava o cartão para fora da viewport.
- Criado `src/mobile-responsive.css` para centralizar a correção responsiva do shell, acesso, dashboard, produtos, modelos, configurações, integrações e demais grids principais.
- Removido o overflow horizontal involuntário em telas pequenas.
- Sidebar passa a ficar recolhida no mobile, com estrutura preparada para menu móvel.
- Cards, grids, filtros, diálogos e tipografia passam a respeitar a largura disponível.

## 2026-09-11 — Correção do Quality Gate

- Corrigida a aplicação repetida do patch que estava duplicando `aiBrain` e `qualityChecks` em `AppV04.jsx`.
- O patch passou a ser idempotente e remove declarações duplicadas antes de aplicar novas alterações.
- Mantida a regra de bloquear vídeo sem aprovação do Quality Gate.
- Build de produção deve ser validado novamente antes de considerar o deploy como concluído.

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

## 2026-09-11 — Medição real de IA e arquitetura

- `server/aiBrain.js` passou a preservar uso real retornado pela OpenAI: tokens de entrada, saída, cache, modelo e request ID.
