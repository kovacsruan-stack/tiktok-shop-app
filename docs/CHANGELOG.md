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

## 2026-09-11 — Medição real de IA e arquitetura

- `server/aiBrain.js` passou a preservar uso real retornado pela OpenAI: tokens de entrada, saída, cache, modelo e request ID.
- `src/services/aiBrain.js` passou a registrar o custo da chamada usando os tokens efetivamente retornados, deixando de depender apenas de estimativas fixas.
- `src/services/videoProvider.js` passou a registrar consumo estimado do Google Video após geração concluída, incluindo duração, modelo, resolução e interaction ID.
- `docs/ARCHITECTURE.md` foi consolidado em torno de um pipeline único de criação: Produto → Verificação → Oportunidade → Modelo → Direção criativa → Visual → Quality Gate → Copy/Roteiro → Vídeo → Resultado → Aprendizado.
- `docs/DATA_MODEL.md` passou a definir as entidades necessárias para futura persistência server-side e ledger financeiro append-only.

**Commits:**
- `1dfc22aa96e9529d9f57e43ab1cb3bdf0ba1e6b3`
- `83b87dee933495ffc6486194c35ed9c9e2ed60c8`
- `8127ae23c6402a88fb5d7fbe8cf6bed047842c25`
- `828ec2a3d7fff40770aa270912e64e27dbb99347`
- `3f9adec7741c3032734b82ef99cb7cf3bbfcec59`
- `64ebed8b3a1dc8ef333f0058505e3636c09a317a`

## 2026-09-11 — ContentProject

- Criada `src/data/contentProject.js` como entidade central da criação.
- O agregado conecta produto, análise, estratégia, modelo, conceito, imagem, storyboard, vídeo, copy, campanha e resultados.
- Adicionados `status`, `currentStage`, `timeline`, `createdAt` e `updatedAt`.
- `src/data/contentLibrary.js` passou a anexar `projectId` e `project` aos conteúdos salvos, mantendo compatibilidade com a biblioteca existente.
- Criados testes em `src/data/contentProject.test.js` para validar o agregado e a etapa atual.

**Commits:**
- `98a414fccd70ed13d9381dbbeda46568497dff80`
- `bc0b6f67f2e81a08ba53d8978a9bfe68ed78ccad`
- `afe923072753bbac8a1f1171ba2307e7d3ce7613`

**Próximo passo:** Quality Gate obrigatório antes da geração de vídeo.
