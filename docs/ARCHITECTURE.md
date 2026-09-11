# Arquitetura — Achados em 1 Min

## Objetivo

O Achados em 1 Min deve funcionar como um fluxo único de criação orientado por IA, sem expor complexidade técnica desnecessária ao usuário.

## Fluxo principal

```text
Produto → Verificação → Oportunidade → Modelo → Direção criativa → Visual → Quality Gate → Copy/Roteiro → Vídeo → Resultado → Aprendizado
```

## Camadas

### Interface

React/Vite. As áreas principais continuam separadas por responsabilidade:

- Início
- Produtos
- Modelos
- Meus conteúdos
- Resultados
- IA e custos
- Configurações

A simplificação visual deve reduzir redundância, não remover etapas necessárias.

### Estado de projeto

Cada criação deve ser tratada conceitualmente como um `ContentProject`, contendo produto, modelo, objetivo, estratégia, conceitos visuais, assets aprovados, roteiro, copy, vídeo, resultado e custo.

Enquanto a persistência server-side não estiver conectada, o navegador pode continuar mantendo o estado operacional local. Nenhum saldo financeiro real deve depender somente desse estado.

### Orquestração de IA

`server/aiBrain.js` é a camada central para tarefas textuais e de decisão. As respostas OpenAI agora carregam, quando disponíveis, modelo, request ID e uso real de tokens para permitir reconciliação de custos no frontend.

### Mídia

Imagem e vídeo permanecem em `server/mediaHandlers.js`. Geração com referência deve falhar de forma explícita quando a referência ou payload for inválido; não deve trocar silenciosamente uma geração com referência por uma geração sem referência quando isso comprometer a fidelidade esperada.

### Segurança

Todos os endpoints `/api/*` continuam protegidos por token de acesso, limite de payload, rate limit e validação de URLs externas. `/healthz` permanece público para health check.

### Custos

A unidade financeira interna é USD:

- 100 créditos = US$ 1
- 1 crédito = US$ 0,01

O sistema deve preferir uso real retornado pelo provider quando disponível. Estimativas só devem ser usadas quando o provider não retornar dados suficientes.

A carteira atual é um controle interno no navegador. Ela não representa o saldo financeiro da OpenAI ou Google. A OpenAI disponibiliza uso individual nas respostas e também no Usage Dashboard, portanto o projeto deve usar o `usage` da resposta sempre que possível e manter reconciliação externa como fonte de auditoria. citeturn0search6

## Persistência alvo

Para produção, dados de negócio e financeiro devem sair do `localStorage` e ir para um datastore server-side:

- usuários e sessões
- produtos
- modelos
- projetos de conteúdo
- assets e referências
- ledger de créditos
- consumo de API
- limites
- resultados
- aprendizados

O Render documenta que o filesystem padrão dos serviços é efêmero e recomenda Postgres ou Key Value para dados persistentes. citeturn0search2turn0search4

A arquitetura atual continua em um único serviço para reduzir complexidade. A separação frontend/backend/worker/datastore fica como etapa de produção quando a carga justificar.

## Regra de cobrança

A evolução da carteira deve seguir:

1. estimar custo antes da ação;
2. autorizar/reservar créditos;
3. executar provider;
4. capturar o custo real retornado;
5. ajustar a reserva;
6. devolver eventual diferença;
7. registrar request ID e provider.

Nenhuma recarga real deve ser considerada concluída apenas por alteração no navegador. Pagamento real exige gateway, confirmação server-side, webhook idempotente e ledger persistente.

## Política de qualidade

- produto não verificado não recebe score comercial definitivo;
- imagem não aprovada não segue automaticamente para vídeo;
- falha de provider aparece com contexto suficiente para diagnóstico;
- conteúdo já aprovado é reutilizado sempre que possível para evitar custo desnecessário.

## Política de evolução

Antes de adicionar uma nova tela, verificar se a função pode ser incorporada ao fluxo existente. Antes de remover uma tela, verificar se ela representa uma responsabilidade única do produto. Toda alteração relevante deve gerar commit e registro no `PROJECT_STATE.md` e/ou `CHANGELOG.md`.
