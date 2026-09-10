# Decisions V0.9

- DEC-001: Produto selecionado pelo usuário é obrigatório.
- DEC-002: Nenhum fallback silencioso para outro produto.
- DEC-003: API keys ficam somente no backend.
- DEC-004: Providers ficam atrás de adapters.
- DEC-005: Mock permanece disponível.
- DEC-006: Storyboard é a fonte de verdade para vídeo.
- DEC-007: Veo não pode ser considerado funcionando sem teste real.
- DEC-008: Dados simulados devem ser identificados como simulados.
- DEC-009: `main` não deve ser alterada diretamente.
- DEC-010: Não trocar Gemini Interactions por Veo apenas substituindo o model id; são contratos diferentes e exigem adapter próprio.
- DEC-011: Nenhuma API externa é chamada por testes automatizados.
