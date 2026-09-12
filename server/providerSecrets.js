import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import tls from 'node:tls'

const dataDir = path.resolve(process.env.PROVIDER_SECRET_DATA_DIR || '.data')
const filePath = path.join(dataDir, 'provider-secrets.enc')
const algorithm = 'aes-256-gcm'
const redisPrefix = 'achados-em-1-min:provider-secret:'
const providers = ['openai', 'google']

function getSecretKey() {
  const raw = process.env.PROVIDER_SECRET_KEY
  if (!raw || raw.length < 32) {
    const error = new Error('PROVIDER_SECRET_KEY não configurada ou muito curta.')
    error.status = 500
    error.code = 'PROVIDER_SECRET_KEY_MISSING'
    throw error
  }
  return crypto.createHash('sha256').update(raw).digest()
}

function encryptValue(value) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv(algorithm, getSecretKey(), iv)
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return JSON.stringify({ version: 1, iv: iv.toString('base64'), authTag: cipher.getAuthTag().toString('base64'), data: encrypted.toString('base64') })
}

function decryptValue(payload) {
  const parsed = JSON.parse(payload)
  const decipher = crypto.createDecipheriv(algorithm, getSecretKey(), Buffer.from(parsed.iv, 'base64'))
  decipher.setAuthTag(Buffer.from(parsed.authTag, 'base64'))
  const decrypted = Buffer.concat([decipher.update(Buffer.from(parsed.data, 'base64')), decipher.final()])
  return JSON.parse(decrypted.toString('utf8'))
}

function redisConfig() {
  const raw = String(process.env.REDIS_URL || '').trim()
  if (!raw) return null
  const url = new URL(raw)
  if (!['redis:', 'rediss:'].includes(url.protocol)) throw Object.assign(new Error('REDIS_URL deve usar redis:// ou rediss://.'), { status: 500, code: 'PROVIDER_REDIS_URL_INVALID' })
  return { host: url.hostname, port: Number(url.port || 6379), username: url.username ? decodeURIComponent(url.username) : '', password: url.password ? decodeURIComponent(url.password) : '', tls: url.protocol === 'rediss:' }
}

function encodeRedisCommand(parts) {
  const buffers = [Buffer.from(`*${parts.length}\r\n`)]
  for (const part of parts) {
    const value = Buffer.from(String(part))
    buffers.push(Buffer.from(`$${value.length}\r\n`), value, Buffer.from('\r\n'))
  }
  return Buffer.concat(buffers)
}

function parseRedisReply(buffer) {
  const lineEnd = buffer.indexOf('\r\n')
  if (lineEnd < 0) return null
  const prefix = String.fromCharCode(buffer[0])
  const line = buffer.subarray(1, lineEnd).toString('utf8')
  if (prefix === '+' || prefix === ':') return { value: prefix === ':' ? Number(line) : line, bytes: lineEnd + 2 }
  if (prefix === '-') throw new Error(line)
  if (prefix === '$') {
    const length = Number(line)
    if (length === -1) return { value: null, bytes: lineEnd + 2 }
    const start = lineEnd + 2
    const end = start + length
    if (end + 2 > buffer.length) return null
    return { value: buffer.subarray(start, end).toString('utf8'), bytes: end + 2 }
  }
  throw new Error(`Resposta Redis desconhecida: ${prefix}`)
}

async function redisCommand(parts) {
  const config = redisConfig()
  if (!config) throw new Error('REDIS_URL não configurada.')
  return new Promise((resolve, reject) => {
    let socket
    let settled = false
    let buffer = Buffer.alloc(0)
    const finish = (fn, value) => { if (settled) return; settled = true; socket?.destroy(); fn(value) }
    const readReply = chunk => {
      buffer = Buffer.concat([buffer, chunk])
      try {
        const parsed = parseRedisReply(buffer)
        if (parsed) finish(resolve, parsed.value)
      } catch (error) { finish(reject, error) }
    }
    const rejectSocket = error => finish(reject, error)
    const sendCommand = () => {
      socket.write(encodeRedisCommand(parts))
      socket.on('data', readReply)
    }
    const authenticate = () => {
      if (!config.username && !config.password) return sendCommand()
      let authBuffer = Buffer.alloc(0)
      const onAuthData = chunk => {
        authBuffer = Buffer.concat([authBuffer, chunk])
        try {
          const parsed = parseRedisReply(authBuffer)
          if (!parsed) return
          socket.off('data', onAuthData)
          if (parsed.value !== 'OK') throw new Error('Autenticação no datastore falhou.')
          sendCommand()
        } catch (error) { socket.off('data', onAuthData); finish(reject, error) }
      }
      socket.on('data', onAuthData)
      socket.write(encodeRedisCommand(config.username ? ['AUTH', config.username, config.password] : ['AUTH', config.password]))
    }
    const options = { host: config.host, port: config.port }
    socket = config.tls ? tls.connect({ ...options, servername: config.host }) : net.createConnection(options)
    socket.setTimeout(8000, () => finish(reject, new Error('Tempo limite ao acessar o datastore de providers.')))
    socket.once('error', rejectSocket)
    socket.once(config.tls ? 'secureConnect' : 'connect', authenticate)
  })
}

async function readFileStore() {
  try { return decryptValue(await fs.readFile(filePath, 'utf8')) } catch (error) { if (error?.code === 'ENOENT') return {}; throw error }
}

async function writeFileStore(store) {
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(filePath, encryptValue(store), 'utf8')
}

function envKeyForProvider(providerId) {
  if (providerId === 'openai') return String(process.env.OPENAI_API_KEY || '').trim()
  if (providerId === 'google') return String(process.env.GEMINI_API_KEY || '').trim()
  return ''
}

async function getStoredProvider(providerId) {
  if (redisConfig()) {
    const payload = await redisCommand(['GET', `${redisPrefix}${providerId}`])
    return payload ? decryptValue(payload) : null
  }
  return (await readFileStore())[providerId] || null
}

async function setStoredProvider(providerId, value) {
  if (redisConfig()) return redisCommand(['SET', `${redisPrefix}${providerId}`, encryptValue(value)])
  const store = await readFileStore()
  store[providerId] = value
  return writeFileStore(store)
}

async function deleteStoredProvider(providerId) {
  if (redisConfig()) return redisCommand(['DEL', `${redisPrefix}${providerId}`])
  const store = await readFileStore()
  delete store[providerId]
  return writeFileStore(store)
}

export async function listProviderSecrets() {
  const envKeys = { openai: envKeyForProvider('openai'), google: envKeyForProvider('google') }
  const stored = await Promise.all(providers.map(async id => [id, await getStoredProvider(id)]))
  const storedByProvider = Object.fromEntries(stored)
  const storedSource = redisConfig() ? 'encrypted-redis' : 'encrypted-store'
  return providers.map(id => ({ id, configured: Boolean(envKeys[id] || storedByProvider[id]?.key), updatedAt: storedByProvider[id]?.updatedAt || null, source: envKeys[id] ? 'environment' : (storedByProvider[id]?.key ? storedSource : 'none') }))
}

export async function getProviderSecret(providerId) {
  return envKeyForProvider(providerId) || (await getStoredProvider(providerId))?.key || null
}

export async function setProviderSecret(providerId, key) {
  if (!providers.includes(providerId)) throw new Error('Provider não suportado.')
  return setStoredProvider(providerId, { key, updatedAt: new Date().toISOString() })
}

export async function deleteProviderSecret(providerId) {
  if (!providers.includes(providerId)) throw new Error('Provider não suportado.')
  return deleteStoredProvider(providerId)
}
