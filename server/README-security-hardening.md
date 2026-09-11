# Security hardening

This branch keeps provider API keys from the environment as the preferred source and avoids reading the encrypted store when both supported providers are configured through environment variables.

The HTTP server applies baseline security response headers to JSON, frontend file, and HEAD responses.
