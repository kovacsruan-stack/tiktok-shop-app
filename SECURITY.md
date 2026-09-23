# Security Policy

## Reporting

Do not disclose credentials, API keys, tokens or exploitable details in public issues. Report suspected security vulnerabilities privately to the repository owner.

## Handling rules

- Keep provider credentials server-side.
- Never commit secrets or production configuration.
- Preserve authentication, authorization and validation boundaries.
- Security-sensitive changes require automated validation and focused diff review.
- User-facing security-sensitive flows require local QA before promotion.
