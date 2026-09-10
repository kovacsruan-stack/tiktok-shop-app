# Radar Discovery review

A branch `radar-discovery` contains the first consolidated discovery layer. The changes are intentionally isolated from `main` for review before merge.

## Review order

1. domain scoring
2. normalization/discovery
3. provider registry
4. Radar component
5. image provider configuration
6. future external-source adapters

The existing application shell is intentionally preserved while the new Radar layer is prepared for integration.
