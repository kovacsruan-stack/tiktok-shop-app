# Automação do GitHub / GitHub automation

## Português (Brasil)
Esta pasta reúne a configuração de colaboração e automação do GitHub, incluindo workflows e arquivos de apoio para pull requests. Os workflows executáveis ficam em `workflows/`.

**Cuidados:** revise permissões `GITHUB_TOKEN`, filtros de eventos, ambientes e secrets antes de alterar workflows. Não coloque tokens, credenciais ou dados de execução neste diretório. Alterações de CI devem manter instalação reproduzível e checks obrigatórios.

## English
This directory contains GitHub collaboration and automation configuration, including workflows and pull-request support files. Executable workflows are stored under `workflows/`.

**Maintenance:** review `GITHUB_TOKEN` permissions, event filters, environments, and secrets before changing workflows. Never store tokens, credentials, or execution data here. CI changes must preserve reproducible installs and required checks.
