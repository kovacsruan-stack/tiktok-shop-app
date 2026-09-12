# Roadmap técnico

## Concluído nesta evolução

- Centro de Engenharia
- Dashboard operacional
- Diagnóstico automático
- Histórico de API
- Histórico versionado de produções
- Quality Gate reutilizável
- Auditoria sem dados sensíveis
- Catálogo de custos estimados de IA
- Núcleo de fallback de providers
- Telemetria server-side
- Documentação de arquitetura e operação

## Próxima etapa

### P0
- Conectar Redis/Valkey persistente no ambiente de produção.
- Teste de integração real do cliente Redis/Valkey.
- Teste HTTP autenticado dos endpoints críticos.

### P1
- Integrar o roteador de providers aos fluxos de IA que aceitam retry seguro.
- Capturar tokens reais retornados pelos providers quando disponíveis.
- Persistir histórico de produções no backend para uso multi-dispositivo.
- Dashboard financeiro com custo real por modelo, provider e período.

### P2
- Métricas e auditoria multiusuário.
- Alertas operacionais.
- Comparação A/B de modelos.
- Exportação de relatórios.
- Controle de retenção e limpeza automática.
