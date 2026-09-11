import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

const dataDir = path.resolve(process.env.PROVIDER_SECRET_DATA_DIR || '.data')
const filePath = path.join(dataDir, 'provider-secrets.enc')
const algorithm = 'aes-256-gcm'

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

function encryptStore(store) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv(algorithm, getSecretKey(), iv)
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(store), 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return JSON.stringify({
    version: 1,
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    data: encrypted.toString('base64'),
  })
}

function decryptStore(payload) {
  const parsed = JSON.parse(payload)
  const decipher = crypto.createDecipheriv(
    algorithm,
    getSecretKey(),
    Buffer.from(parsed.iv, 'base64'),
  )
  decipher.setAuthTag(Buffer.from(parsed.authTag, 'base64'))
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(parsed.data, 'base64')),
    decipher.final(),
  ])

  return JSON.parse(decrypted.toString('utf8'))
}

async function readStore() {
  try {
    const encoded = await fs.readFile(filePath, 'utf8')
    return decryptStore(encoded)
  } catch (error) {
    if (error?.code === 'ENOENT') return {}
    throw error
  }
}

async function writeStore(store) {
  const encoded = encryptStore(store)
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(filePath, encoded, 'utf8')
}

function envKeyForProvider(providerId) {
  if (providerId === 'openai') return String(process.env.OPENAI_API_KEY || '').trim()
  if (providerId === 'google') return String(process.env.GEMINI_API_KEY || '').trim()
  return ''
}

export async function listProviderSecrets() {
  const envKeys = {
    openai: envKeyForProvider('openai'),
    google: envKeyForProvider('google'),
  }
  const store = Object.values(envKeys).every(Boolean) ? {} : await readStore()

  return ['openai', 'google'].map(id => ({
    id,
    configured: Boolean(envKeys[id] || store[id]?.key),
    updatedAt: store[id]?.updatedAt || null,
    source: envKeys[id] ? 'environment' : (store[id]?.key ? 'encrypted-store' : 'none'),
  }))
}

export async function getProviderSecret(providerId) {
  const envKey = envKeyForProvider(providerId)
  return envKey || (await readStore())[providerId]?.key || null
}

export async function setProviderSecret(providerId, key) {
  const store = await readStore()
  store[providerId] = {
    key,
    updatedAt: new Date().toISOString(),
  }
  await writeStore(store)
}

export async function deleteProviderSecret(providerId) {
  const store = await readStore()
  delete store[providerId]
  await writeStore(store)
}
