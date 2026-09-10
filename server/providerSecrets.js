import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(serverDir, '..', '.data')
const secretsFile = path.join(dataDir, 'provider-secrets.enc')
const algorithm = 'aes-256-gcm'
const keyLength = 32
const saltLength = 16
const ivLength = 12
const allowedProviders = new Set(['openai', 'google'])

function getMasterKey() {
  const secret = String(process.env.PROVIDER_SECRET_KEY || '')
  if (secret.length < 32) {
    const error = new Error('PROVIDER_SECRET_KEY precisa ter pelo menos 32 caracteres.')
    error.status = 500
    error.code = 'PROVIDER_SECRET_KEY_MISSING'
    throw error
  }
  return secret
}

function deriveKey(salt) {
  return crypto.scryptSync(getMasterKey(), salt, keyLength)
}

async function readStore() {
  try {
    const encoded = await fs.readFile(secretsFile, 'utf8')
    const payload = JSON.parse(encoded)
    const salt = Buffer.from(payload.salt, 'base64')
    const iv = Buffer.from(payload.iv, 'base64')
    const tag = Buffer.from(payload.tag, 'base64')
    const encrypted = Buffer.from(payload.data, 'base64')
    const decipher = crypto.createDecipheriv(algorithm, deriveKey(salt), iv)
    decipher.setAuthTag(tag)
    const plaintext = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
    const parsed = JSON.parse(plaintext)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    if (error.code === 'PROVIDER_SECRET_KEY_MISSING') throw error
    const wrapped = new Error('Não foi possível ler o armazenamento seguro de credenciais.')
    wrapped.status = 500
    wrapped.code = 'PROVIDER_SECRET_STORE_READ_ERROR'
    throw wrapped
  }
}

async function writeStore(store) {
  await fs.mkdir(dataDir, { recursive: true })
  const salt = crypto.randomBytes(saltLength)
  const iv = crypto.randomBytes(ivLength)
  const cipher = crypto.createCipheriv(algorithm, deriveKey(salt), iv)
  const plaintext = Buffer.from(JSON.stringify(store), 'utf8')
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const payload = JSON.stringify({
    version: 1,
    algorithm,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64'),
  })
  await fs.writeFile(secretsFile, payload, { mode: 0o600 })
}

export function isSupportedProvider(providerId) {
  return allowedProviders.has(providerId)
}

export async function listProviderSecrets() {
  const store = await readStore()
  return Object.fromEntries(Object.keys(store).map(id => [id, { configured: Boolean(store[id]) }]))
}

export async function getProviderSecret(providerId) {
  if (!isSupportedProvider(providerId)) return ''
  const store = await readStore()
  return String(store[providerId] || '')
}

export async function saveProviderSecret(providerId, apiKey) {
  if (!isSupportedProvider(providerId)) {
    const error = new Error('Provider não suportado para credencial segura.')
    error.status = 400
    error.code = 'UNSUPPORTED_PROVIDER'
    throw error
  }

  const value = String(apiKey || '').trim()
  if (value.length < 8) {
    const error = new Error('API Key inválida ou vazia.')
    error.status = 400
    error.code = 'INVALID_PROVIDER_KEY'
    throw error
  }

  const store = await readStore()
  store[providerId] = value
  await writeStore(store)
}

export async function removeProviderSecret(providerId) {
  if (!isSupportedProvider(providerId)) return
  const store = await readStore()
  delete store[providerId]
  await writeStore(store)
}
