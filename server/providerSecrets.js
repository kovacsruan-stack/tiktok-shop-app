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
  if (!['redis:', 'rediss:'].includes(url.protocol)) {
    const error = new Error('REDIS_URL deve usar redis:// ou rediss://.')
    error.status = 500
    error.code = 'PROVIDER_REDIS_URL_INVALID'
    throw error
  }
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username ? decodeURIComponent(url.username) : '',
    password: url.password ? decodeURIComponent(url.password) : '',
    tls: url.protocol === 'rediss:',
    database: url.pathname && url.pathname !== '/' ? Number(url.pathname.slice(1)) : null,
  }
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
  const parseAt = offset => {
    if (offset >= buffer.length) return null
    const prefix = String.fromCharCode(buffer[offset])
    const lineEnd = buffer.indexOf('\r\n', offset + 1)
    if (lineEnd === -1) return null
    const line = buffer.subarray(offset + 1, lineEnd).toString('utf8')
    if (prefix === '+' || prefix === ':' || prefix === '-') return { value: prefix === ':' ? Number(line) : line, next: lineEnd + 2, error: prefix === '-' ? new Error(line) : null }
    if (prefix === '$') {
      const length = Number(line)
      if (length === -1) return { value: null, next: lineEnd + 2 }
      const start = lineEnd + 2
      const end = start + length
      if (end + 2 > buffer.length) return null
      return { value: buffer.subarray(start, end).toString('utf8'), next: end + 2 }
    }
    if (prefix === '*') {
      const count = Number(line)
      let next = lineEnd + 2
      const values = []
      for (let index = 0; index < count; index += 1) {
        const parsed = parseAt(next)
        if (!parsed) return null
        if (parsed.error) return parsed
        values.push(parsed.value)
        next = parsed.next
      }
      return { value: values, next }
    }
    throw new Error(`Resposta Redis desconhecida: ${prefix}`)
  }

  const parsed = parseAt(0)
  if (!parsed || parsed.next !== buffer.length) return null
  if (parsed.error) throw parsed.error
  return parsed.value
}

async function redisCommand(parts) {
  const config = redisConfig()
  if (!config) throw new Error('REDIS_URL não configurada.')

  return new Promise((resolve, reject) => {
    let socket
    let data = Buffer.alloc(0)
    let settled = false
    const finish = (callback, value) => {
      if (settled) return
      settled = true
      socket?.destroy()
      callback(value)
    }
    const handleData = chunk => {
      data = Buffer.concat([data, chunk])
      try {
        const result = parseRedisReply(data)
        if (result !== null && result !== undefined) finish(resolve, result)
      } catch (error) {
        finish(reject, error)
      }
    }
    const onError = error => finish(reject, error)
    const onReady = async () => {
      try {
        if (config.username || config.password) {
          const authParts = config.username ? ['AUTH', config.username, config.password] : ['AUTH', config.password]
          const authResult = await new Promise((authResolve, authReject) => {
            let authData = Buffer.alloc(0)
            const onAuthData = chunk => {
              authData = Buffer.concat([authData, chunk])
              try {
                const result = parseRedisReply(authData)
                if (result === null || result === undefined) return
                socket.off('data', onAuthData)
                authResolve(result)
              } catch (error) {
                socket.off('data', onAuthData)
                authReject(error)
              }
            }
            socket.on('data', onAuthData)
            socket.write(encodeRedisCommand(authParts))
          })
          if (authResult !== 'OK') throw new Error('Autenticação no datastore falhou.')
        }
        if (config.database !== null && Number.isInteger(config.database) && config.database > 0) socket.write(encodeRedisCommand(['SELECT', config.database]))
        socket.write(encodeRedisCommand(parts))
      } catch (error) {
        finish(reject, error)
      }
    }

    const options = { host: config.host, port: config.port }
    socket = config.tls ? tls.connect({ ...options, servername: config.host }) : net.createConnection(options)
    socket.setTimeout(8000, () => finish(reject, new Error('Tempo limite ao acessar o datastore de providers.')))
    socket.once('error', onError)
    socket.once(config.tls ? 'secureConnect' : 'connect', onReady)
    socket.on('data', handleData)
  })
}

async function readFileStore() {
  try {
    return decryptValue(await fs.readFile(filePath, 'utf8'))
  } catch (error) {
    if (error?.code === 'ENOENT') return {}
    throw error
  }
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
  if (redisConfig()) {
    await redisCommand(['SET', `${redisPrefix}${providerId}`, encryptValue(value)])
    return
  }
  const store = await readFileStore()
  store[providerId] = value
  await writeFileStore(store)
}

async function deleteStoredProvider(providerId) {
  if (redisConfig()) {
    await redisCommand(['DEL', `${redisPrefix}${providerId}`])
    return
  }
  const store = await readFileStore()
  delete store[providerId]
  await writeFileStore(store)
}

export async function listProviderSecrets() {
  const envKeys = { openai: envKeyForProvider('openai'), google: envKeyForProvider('google') }
  const stored = await Promise.all(providers.map(async id => [id, await getStoredProvider(id)]))
  const storedByProvider = Object.fromEntries(stored)
  const storedSource = redisConfig() ? 'encrypted-redis' : 'encrypted-store'
  return providers.map(id => ({
    id,
    configured: Boolean(envKeys[id] || storedByProvider[id]?.key),
    updatedAt: storedByProvider[id]?.updatedAt || null,
    source: envKeys[id] ? 'environment' : (storedByProvider[id]?.key ? storedSource : 'none'),
  }))
}

export async function getProviderSecret(providerId) {
  return envKeyForProvider(providerId) || (await getStoredProvider(providerId))?.key || null
}

export async function setProviderSecret(providerId, key) {
  if (!providers.includes(providerId)) throw new Error('Provider não suportado.')
  await setStoredProvider(providerId, { key, updatedAt: new Date().toISOString() })
}

export async function deleteProviderSecret(providerId) {
  if (!providers.includes(providerId)) throw new Error('Provider não suportado.')
  await deleteStoredProvider(providerId)
}
