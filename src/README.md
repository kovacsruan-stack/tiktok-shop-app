# Frontend application source

## Português (Brasil)
Esta pasta concentra a aplicação React. `AppV04.jsx` coordena a composição da experiência; `components/` contém telas e componentes de interface; `data/` reúne modelos, regras e fluxos de domínio usados pelo frontend; `hooks/` concentra hooks reutilizáveis; `services/` isola integrações e acesso a serviços.

### Diretrizes
- Mantenha regras de negócio fora de componentes visuais sempre que possível.
- Valide entradas antes de chamar serviços externos.
- Não coloque chaves privadas ou tokens no bundle do navegador.
- Prefira estados explícitos de carregamento, erro e vazio.
- Teste funções de domínio de forma isolada e fluxos críticos via E2E.

## English
This directory contains the React application. `AppV04.jsx` composes the user experience; `components/` contains UI screens and components; `data/` holds frontend domain models, rules, and workflows; `hooks/` provides reusable hooks; `services/` isolates integrations and service access.

### Guidelines
- Keep business rules outside visual components where practical.
- Validate input before calling external services.
- Never bundle private keys or tokens into browser code.
- Model loading, error, and empty states explicitly.
- Unit-test domain functions and cover critical flows with E2E tests.
