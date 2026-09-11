# ACHADOS EM 1 MIN — ESTADO DO PROJETO

## O que é o projeto

Achados em 1 Min é uma aplicação React/Vite para cadastrar produtos, organizar um catálogo salvo e conduzir uma criação com IA com aprovação humana antes de avançar entre etapas.

## Estado atual

| Módulo | Estado | Natureza |
|---|---|---|
| Cadastro de produtos | 🟢 funcional | link/manual |
| Catálogo salvo | 🟢 funcional | localStorage |
| Product Domain | 🟢 funcional | determinístico |
| Creative Intelligence | 🟢 funcional | determinístico |
| Creative Director | 🟢 funcional | recomendação local |
| Creative Score | 🟢 funcional | determinístico |
| Campaign Score | 🟢 funcional | determinístico |
| Quality Gate | 🟢 funcional | determinístico |
| Prompt Engine | 🟢 funcional | local |
| Storyboard | 🟢 funcional | local |
| Video Director | 🟡 preparado | provider real ainda precisa validação end-to-end |
| OpenAI Images | 🟡 preparado | REAL no backend; mock apenas para desenvolvimento |
| Gemini/Interactions | 🟡 preparado | não validado end-to-end |
| Veo | 🔴 não implementado | não substituir Gemini por nome de modelo |
| Campaign Builder | 🟡 parcial | builder local |
| Learning Engine | 🟡 parcial | localStorage |
| Content Library | 🟢 funcional | localStorage |
| Model Library | 🟢 funcional | localStorage |
| Analytics | 🟡 parcial | métricas manuais/simuladas |
| A/B Testing | 🟡 estrutural | comparação completa pendente |
| Campaign Workspace | 🟡 parcial | conteúdo salvo existe |

## Branch ativa

`main` é a branch ativa do projeto. O fluxo atual não depende da branch antiga `radar-discovery`.

## Versão

V0.9 técnica.

## Fluxo atual

**Cadastrar produto → Catálogo de produtos → Estratégia → Criativos → Storyboard → Vídeo → Conteúdo → Resultados**

A IA recomenda e gera partes do fluxo, mas a aprovação humana continua sendo o gate entre as etapas principais.

## Produtos

O catálogo não é mais preenchido automaticamente com oportunidades mock. O usuário adiciona produtos por link ou manualmente. O cadastro manual aceita imagem do produto e normaliza preços digitados com vírgula decimal. Produtos e alterações do catálogo são persistidos em `achados-em-1-min:imported-products` no localStorage.

A importação por URL tenta obter dados públicos. Quando a página está bloqueada ou incompleta, o produto parcial é encaminhado para complementação manual. CAPTCHA e URLs de desafio não devem ser tratados como imagens do produto.

A integração oficial de TikTok Shop permanece separada e não é requisito para o fluxo atual de cadastro.

## IA e credenciais

OpenAI e Google são configurados pela interface de integrações e as credenciais são armazenadas no backend usando `PROVIDER_SECRET_KEY`. O frontend não deve persistir API Keys reais.

OpenAI Images usa o adapter server-side com `gpt-image-2` como modelo padrão. O provider de vídeo implementado continua sendo Gemini Interactions com `gemini-omni-1.1-flash`; Veo não é implementado por simples troca de model id.

## Mock

Mock continua disponível para desenvolvimento/testes. Em produção, uma falha do provider real não deve ser convertida silenciosamente em uma imagem ou vídeo mock apresentado como resultado real.

## Validação

O repositório possui testes determinísticos em `tests/`. O pipeline possui GitHub Actions em `.github/workflows/ci.yml` executando instalação, lint, testes e build.

Na auditoria de 11/09/2026, o último workflow do commit `d164c094ed505c3a7f70137980543c33c8410c19` falhou no `lint` por três problemas: atribuição inútil em `server/genericProductImport.js`, nome de função `useProduct` acionando a regra de Hooks em `src/components/ProductManager.jsx` e `preserve-caught-error` em `src/services/imageProvider.js`. Testes e build desse workflow foram pulados por causa da falha do lint.

O Render, por outro lado, conseguiu compilar e colocar a aplicação no ar nos commits recentes.

## Arquitetura ativa

- `src/main.jsx`: entrada do aplicativo.
- `src/AppV04.jsx`: fluxo ativo principal.
- `src/components/ProductManager.jsx`: cadastro e catálogo de produtos.
- `src/components/SettingsPage.jsx`: configurações de projeto, IA e preferências.
- `src/services/productProvider.js`: leitura do catálogo salvo.
- `src/services/imageProvider.js`: provider de imagem.
- `src/services/videoProvider.js`: provider de vídeo.
- `server/mediaHandlers.js`: fronteira server-side de mídia.
- `server/providerSecrets.js`: armazenamento criptografado de credenciais.
- `server/imageServer.js`: servidor HTTP, API e frontend no Render.

## Legado conhecido

A entrada antiga `src/App.jsx` foi removida porque não era montada por `src/main.jsx`. O componente `src/components/RadarDiscovery.jsx` e o dataset legado `src/data/discovery.js` também foram removidos. `src/AppV04.jsx` ainda contém internamente partes antigas do componente Radar e discovery para preservar compatibilidade, mas a experiência visível atual prioriza cadastro e catálogo salvo.

## Riscos atuais

1. O CI está vermelho por três erros de lint conhecidos e precisa ser corrigido antes de considerar o repositório saudável.
2. O armazenamento de credenciais em `server/providerSecrets.js` usa arquivo local criptografado. O serviço Render atual está no plano Free e sem disco persistente; portanto, credenciais salvas pelo painel podem ser perdidas após reinício/redeploy.
3. As APIs de provider em `server/imageServer.js` não possuem autenticação de usuário própria. Se o serviço for público, os endpoints de geração/configuração precisam de uma camada de autenticação/autorização antes de uso multiusuário.
4. O catálogo e o estado do workspace usam localStorage; ainda não existe persistência por usuário em banco.
5. A autenticação do provider confirma acesso à API, mas não garante que uma operação específica de geração esteja liberada por quota, billing ou política da conta.
6. A documentação antiga e o `.env.example` tinham referência ao modelo de imagem inexistente no adapter atual; ambos foram alinhados para `gpt-image-2`.
7. O repositório ainda contém documentação histórica de Lovable/Netlify que não representa o runtime atual do Render e deve ser tratada como legado, não como arquitetura ativa.

## Próximas prioridades

1. Corrigir os três erros de lint e obter CI verde.
2. Fazer teste end-to-end da geração de imagem real e confirmar que a resposta é realmente do provider, sem fallback mock silencioso.
3. Validar o armazenamento das credenciais no Render e decidir entre variáveis de ambiente, disco persistente ou armazenamento externo.
4. Adicionar autenticação/autorização aos endpoints administrativos e de geração antes de transformar o app em serviço multiusuário.
5. Fazer teste end-to-end do vídeo Gemini quando houver quota disponível.
6. Substituir gradualmente o código legado do Radar em `AppV04.jsx` por uma tela de Produtos dedicada.
7. Migrar catálogo e estado do workspace de localStorage para persistência real quando o produto estiver pronto para múltiplos usuários.
