# Aplicação frontend / Frontend application

## Português (Brasil)
Contém a aplicação React/Vite entregue ao navegador. `main.jsx` inicializa a interface e `AppV04.jsx` concentra a composição principal atualmente observada. A pasta também organiza componentes, hooks, serviços, dados de interface e folhas de estilo.

Regras de manutenção:
- mantenha componentes visuais separados de integrações e estado de domínio;
- centralize chamadas à API em serviços apropriados;
- não inclua chaves de provedores no código cliente;
- preserve acessibilidade, responsividade e estados de carregamento/erro;
- atualize testes quando alterar fluxos de produto, descoberta ou geração.

## English
Contains the React/Vite frontend delivered to the browser. `main.jsx` initializes the interface and `AppV04.jsx` currently contains the main application composition. The directory also organizes components, hooks, services, UI data, and stylesheets.

Maintenance rules:
- keep visual components separate from integrations and domain state;
- centralize API calls in appropriate services;
- never include provider keys in client-side code;
- preserve accessibility, responsiveness, and loading/error states;
- update tests when changing product, discovery, or generation workflows.
