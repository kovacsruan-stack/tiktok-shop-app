# Modelo de dados alvo

A persistência server-side será introduzida sem quebrar o armazenamento local atual.

## Entidades principais

### users
- `id`
- `email`
- `name`
- `created_at`
- `updated_at`

### products
- `id`
- `user_id`
- `name`
- `category`
- `description`
- `url`
- `image_url`
- `source`
- `verified_at`
- `opportunity_score`
- `analysis_json`
- `created_at`
- `updated_at`

### models
- `id`
- `user_id`
- `name`
- `status`
- `identity_json`
- `reference_count`
- `created_at`
- `updated_at`

### content_projects
- `id`
- `user_id`
- `product_id`
- `model_id`
- `objective`
- `format_id`
- `status`
- `current_step`
- `strategy_json`
- `created_at`
- `updated_at`

### assets
- `id`
- `project_id`
- `type`
- `provider`
- `provider_model`
- `url`
- `storage_key`
- `status`
- `metadata_json`
- `created_at`

### usage_events
- `id`
- `user_id`
- `project_id`
- `provider`
- `model`
- `action`
- `request_id`
- `input_tokens`
- `output_tokens`
- `estimated_cost_usd`
- `actual_cost_usd`
- `created_at`

### credit_ledger
- `id`
- `user_id`
- `type` (`credit`, `debit`, `reservation`, `release`, `adjustment`)
- `amount_usd`
- `credits`
- `reference_id`
- `description`
- `created_at`

### performance_results
- `id`
- `user_id`
- `project_id`
- `platform`
- `metrics_json`
- `captured_at`

### learnings
- `id`
- `user_id`
- `scope`
- `rule`
- `evidence_json`
- `confidence`
- `created_at`

## Integridade financeira

O ledger deve ser append-only. O saldo é derivado da soma das movimentações confirmadas; não deve ser editado diretamente para corrigir uma transação.

Uma reserva deve ter vínculo com a ação que a criou. Em caso de falha da API, a reserva é liberada. Em caso de sucesso, a reserva é capturada pelo custo real.

## Migração

A primeira versão server-side deve aceitar os dados existentes do navegador como importação inicial, sem apagar o armazenamento local até a confirmação da migração.

A migração financeira deve ser conservadora: créditos existentes no navegador podem ser importados como saldo interno inicial, mas nunca devem ser tratados como pagamento confirmado.
