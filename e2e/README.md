# Testes E2E / End-to-end tests

## Português (Brasil)
Contém testes de navegador que validam jornadas da aplicação de ponta a ponta. A configuração do Playwright fica em `playwright.config.ts`; os testes devem verificar a experiência integrada, sem depender de credenciais reais ou serviços pagos quando houver modo mock.

Use dados sintéticos, limpe o estado criado pelo teste e não publique screenshots ou traces que contenham segredos, dados pessoais ou conteúdo privado.

## English
Contains browser tests that validate end-to-end application journeys. Playwright configuration lives in `playwright.config.ts`. Tests should cover the integrated experience without depending on real credentials or paid services when mock mode is available.

Use synthetic data, clean up test state, and never publish screenshots or traces containing secrets, personal data, or private content.
