# Créditos e Billing

## Regra principal

O Achados em 1 Min pode ter uma carteira própria de créditos para controlar o orçamento de uso do aplicativo, mas esses créditos não são moeda da OpenAI nem do Google.

Exemplo interno definido:

- R$ 1,00 reservado no aplicativo = 10 créditos
- R$ 50,00 = 500 créditos

Isso é uma unidade de controle do produto. Não significa que R$ 50 pagos ao Achados sejam automaticamente depositados na conta OpenAI ou Google.

## O que os providers fazem

A OpenAI possui seu próprio faturamento pré-pago e saldo de créditos. O saldo é consumido pelo uso da API e pode ter limites por organização/projeto.

O Google Gemini também possui faturamento próprio, incluindo pré-pagamento para contas elegíveis. O saldo é associado à conta de faturamento/projeto, não à chave individual.

## Arquitetura planejada

1. Usuário compra créditos no Achados através de um gateway de pagamento.
2. O gateway confirma o pagamento por webhook no servidor.
3. O servidor registra o pagamento como confirmado.
4. A carteira interna recebe os créditos correspondentes.
5. Cada ação calcula seu custo interno antes de chamar a API.
6. Se não houver créditos suficientes, a ação é bloqueada antes do consumo.
7. O consumo interno é registrado junto com o custo estimado do provider.
8. O billing real da OpenAI/Google continua sendo administrado nas respectivas contas de API.

## O que já está implementado

- `src/services/creditWallet.js`: carteira local e conversão R$ -> créditos.
- `src/components/CreditCenter.jsx`: interface da carteira.
- `src/credit-center.css`: interface responsiva.
- `src/components/CostCenter.jsx`: Central de Custos integrada à carteira.

## O que não deve ser feito

Não tratar o saldo interno como saldo real do provider e não prometer que uma compra feita no Achados será automaticamente enviada para OpenAI ou Google sem uma integração oficial de billing/pagamento.

## Próxima etapa de billing

Para pagamentos reais, será necessário escolher um gateway compatível com a operação do produto e implementar checkout, confirmação server-side, webhook idempotente, ledger de pagamentos e proteção contra fraude/duplicidade. A integração só deve creditar a carteira após confirmação server-side.
