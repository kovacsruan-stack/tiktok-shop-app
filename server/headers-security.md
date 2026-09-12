# Headers HTTP defensivos

As respostas que usam `securityHeaders` recebem `nosniff`, uma política restritiva de referenciador, bloqueio de enquadramento e uma Permissions-Policy mínima.

A aplicação deve manter o mesmo conjunto de headers nas respostas JSON e nos arquivos estáticos quando a camada de servidor principal for atualizada.
