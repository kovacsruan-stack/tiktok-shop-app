import net from 'node:net'
import tls from 'node:tls'

function redisConfig() {
  const raw = String(process.env.REDIS_URL || '').trim()
  if (!raw) return null
  const url = new URL(raw)
  if (!['redis:', 'rediss:'].includes(url.protocol)) throw Object.assign(new Error('REDIS_URL deve usar redis:// ou rediss://.'), { status: 500, code: 'REDIS_URL_INVALID' })
  return { host: url.hostname, port: Number(url.port || 6379), username: url.username ? decodeURIComponent(url.username) : '', password: url.password ? decodeURIComponent(url.password) : '', tls: url.protocol === 'rediss:' }
}

function encode(parts) {
  const buffers = [Buffer.from(`*${parts.length}\r\n`)]
  for (const part of parts) { const value = Buffer.from(String(part)); buffers.push(Buffer.from(`$${value.length}\r\n`), value, Buffer.from('\r\n')) }
  return Buffer.concat(buffers)
}

function parse(buffer) {
  const lineEnd = buffer.indexOf('\r\n')
  if (lineEnd < 0) return null
  const prefix = String.fromCharCode(buffer[0])
  const line = buffer.subarray(1, lineEnd).toString('utf8')
  if (prefix === '+' || prefix === ':') return { value: prefix === ':' ? Number(line) : line }
  if (prefix === '-') throw new Error(line)
  if (prefix === '$') { const length = Number(line); if (length === -1) return { value: null }; const start = lineEnd + 2; const end = start + length; if (end + 2 > buffer.length) return null; return { value: buffer.subarray(start, end).toString('utf8') } }
  throw new Error(`Resposta Redis desconhecida: ${prefix}`)
}

async function command(parts) {
  const config = redisConfig()
  if (!config) throw new Error('REDIS_URL não configurada.')
  return new Promise((resolve, reject) => {
    let socket
    let settled = false
    let buffer = Buffer.alloc(0)
    const finish = (fn, value) => { if (settled) return; settled = true; socket?.destroy(); fn(value) }
    const readReply = chunk => { buffer = Buffer.concat([buffer, chunk]); try { const parsed = parse(buffer); if (parsed) finish(resolve, parsed.value) } catch (error) { finish(reject, error) } }
    const onError = error => finish(reject, error)
    const send = () => { socket.write(encode(parts)); socket.on('data', readReply) }
    const authenticate = () => {
      if (!config.username && !config.password) return send()
      let authBuffer = Buffer.alloc(0)
      const onAuthData = chunk => { authBuffer = Buffer.concat([authBuffer, chunk]); try { const parsed = parse(authBuffer); if (!parsed) return; socket.off('data', onAuthData); if (parsed.value !== 'OK') throw new Error('Autenticação no datastore falhou.'); send() } catch (error) { socket.off('data', onAuthData); finish(reject, error) } }
      socket.on('data', onAuthData)
      socket.write(encode(config.username ? ['AUTH', config.username, config.password] : ['AUTH', config.password]))
    }
    socket = config.tls ? tls.connect({ host: config.host, port: config.port, servername: config.host }) : net.createConnection({ host: config.host, port: config.port })
    socket.setTimeout(8000, () => finish(reject, new Error('Tempo limite ao acessar o datastore Redis.')))
    socket.once('error', onError)
    socket.once(config.tls ? 'secureConnect' : 'connect', authenticate)
  })
}

export function hasRedis() { return Boolean(redisConfig()) }
export async function redisGet(key) { return command(['GET', key]) }
export async function redisSet(key, value) { return command(['SET', key, value]) }
export async function redisDelete(key) { return command(['DEL', key]) }
