import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getStore } from '@netlify/blobs'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(serverDir, '..', '.data')
const secretsFile = path.join(dataDir, 'provider-secrets.enc')
const blobStoreName = 'achados-em-1-min-provider-secrets'
const blobKey = 'credentials'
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

function isNetlifyRuntime() {
  return process.env.NETLIFY === 'true'
    || Boolean(process.env.NETLIFY_RUNTIME)
    || Boolean(process.env.NETLIFY_FUNCTIONS_VERSION)
    || Boolean(process.env.CONTEXT)
    || Boolean(process.env.DEPLOY_ID)
    || Boolean(process.env.DEPLOY_PRIME_URL)
}

function decryptStore(encoded) {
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
}

function encryptStore(store) {
  const salt = crypto.randomBytes(saltLength)
  const iv = crypto.randomBytes(ivLength)
  const cipher = crypto.createCipheriv(algorithm, deriveKey(salt), iv)
  const plaintext = Buffer.from(JSON.stringify(store), 'utf8')
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()])
  return JSON.stringify({
    version: 1,
    algorithm,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64'),
  })
}

async function readStore() {
  getMasterKey()

  if (isNetlifyRuntime()) {
    try {
      const store = getStore(blobStoreName)
      const encoded = await store.get(blobKey)
      return encoded ? decryptStore(encoded) : {}
    } catch (error) {
      if (error.code === 'PROVIDER_SECRET_KEY_MISSING') throw error
      const wrapped = new Error('Não foi possível ler o armazenamento seguro de credenciais no Netlify Blobs.')
      wrapped.status = 500
      wrapped.code = 'PROVIDER_SECRET_STORE_READ_ERROR'
      throw wrapped
    }
  }

  try {
    const encoded = await fs.readFile(secretsFile, 'utf8')
    return decryptStore(encoded)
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
  const encoded = encryptStore(store)

  if (isNetlifyRuntime()) {
    try {
      const netlifyStore = getStore(blobStoreName)
      await netlifyStore.set(blobKey, encoded, { metadata: { encrypted: true, version: 1 } })
      return
    } catch (error) {
      const wrapped = new Error('Não foi possível salvar as credenciais no Netlify Blobs. Verifique se o armazenamento do site está disponível.')
      wrapped.status = 500
      wrapped.code = 'PROVIDER_SECRET_STORE_WRITE_ERROR'
      throw wrapped
    }
  }

  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(secretsFile, encoded, { mode: 0o600 })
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
