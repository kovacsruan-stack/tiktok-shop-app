import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { getStore } from '@netlify/blobs'

const dataDir = path.resolve(process.env.PROVIDER_SECRET_DATA_DIR || '.data')
const filePath = path.join(dataDir, 'provider-secrets.enc')
const blobStoreName = process.env.PROVIDER_SECRET_BLOB_STORE || 'provider-secrets'
const blobKey = process.env.PROVIDER_SECRET_BLOB_KEY || 'providers.enc'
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

function useNetlifyBlobs() {
  return process.env.NETLIFY === 'true'
    || Boolean(process.env.NETLIFY_FUNCTIONS_VERSION)
    || Boolean(process.env.CONTEXT)
    || Boolean(process.env.DEPLOY_ID)
    || Boolean(process.env.DEPLOY_PRIME_URL)
}

async function readStore() {
  if (useNetlifyBlobs()) {
    try {
      const netlifyStore = getStore(blobStoreName)
      const encoded = await netlifyStore.get(blobKey)
      return encoded ? decryptStore(encoded) : {}
    } catch (error) {
      if (error?.code === 'BLOB_NOT_FOUND') return {}
      const wrapped = new Error('Não foi possível ler as credenciais do Netlify Blobs. Verifique se o armazenamento do site está disponível.')
      wrapped.status = 500
      wrapped.code = 'PROVIDER_SECRET_STORE_READ_ERROR'
      throw wrapped
    }
  }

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

  if (useNetlifyBlobs()) {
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
  await fs.writeFile(filePath, encoded, 'utf8')
}

export async function listProviderSecrets() {
  const store = await readStore()
  return Object.entries(store).map(([id, value]) => ({
    id,
    configured: Boolean(value?.key),
    updatedAt: value?.updatedAt || null,
  }))
}

export async function getProviderSecret(providerId) {
  const store = await readStore()
  return store[providerId]?.key || null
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
