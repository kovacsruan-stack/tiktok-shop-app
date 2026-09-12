import dns from 'node:dns/promises'
import net from 'node:net'

function isBlockedIPv4(address) {
  const [a, b, c] = address.split('.').map(Number)
  if (![a, b, c].every(Number.isFinite)) return true
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a === 192 && b === 0 && c === 0) return true
  if (a === 198 && b === 18) return true
  if (a === 198 && b === 19) return true
  if (a === 198 && b === 51 && c === 100) return true
  if (a === 203 && b === 0 && c === 113) return true
  if (a >= 224) return true
  return false
}

function normalizeMappedIpv4(address) {
  const normalized = String(address || '').toLowerCase()
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length)
    if (net.isIPv4(mapped)) return mapped
  }
  return normalized
}

function isBlockedIPv6(address) {
  const normalized = address.toLowerCase()
  return normalized === '::' || normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')
}

export function isPrivateOrSpecialAddress(address) {
  const normalized = normalizeMappedIpv4(address)
  const family = net.isIP(normalized)
  if (family === 4) return isBlockedIPv4(normalized)
  if (family === 6) return isBlockedIPv6(normalized)
  return true
}

export async function assertSafeExternalUrlResolved(value) {
  let parsed
  try { parsed = new URL(String(value || '').trim()) } catch { throw new Error('URL externa inválida.') }
  if (parsed.protocol !== 'https:') throw new Error('URLs externas precisam usar HTTPS.')
  const hostname = parsed.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) throw new Error('Destino local não permitido.')

  if (net.isIP(hostname)) {
    if (isPrivateOrSpecialAddress(hostname)) throw new Error('Destino de rede privada ou especial não permitido.')
    return parsed
  }

  const addresses = await dns.lookup(hostname, { all: true, verbatim: true })
  if (!addresses.length || addresses.some(({ address }) => isPrivateOrSpecialAddress(address))) {
    throw new Error('O domínio resolve para uma rede privada ou especial não permitida.')
  }
  return parsed
}
