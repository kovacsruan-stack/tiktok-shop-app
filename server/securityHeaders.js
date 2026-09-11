export function securityHeaders({ contentType, cacheControl } = {}) {
  return {
    'Content-Type': contentType || 'text/plain; charset=utf-8',
    'Cache-Control': cacheControl || 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=() ',
  }
}
