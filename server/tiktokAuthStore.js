import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getStore } from '@netlify/blobs'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(serverDir, '..', '.data')
const secretsFile = path.join(dataDir, 'tiktok-auth.enc')
const blobStoreName = 'achados-em-1-min-tiktok-auth'
const blobKey = 'tokens'
const algorithm = 'aes-256-gcm'
const keyLength = 32
const saltLength = 16
const ivLength = 12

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

function useNetlifyBlobs() {
  return process.env.NETLIFY === 'true'
    || Boolean(process.env.NETLIFY_FUNCTIONS_VERSION)
    || Boolean(process.env.CONTEXT)
    || Boolean(process.env.DEPLOY_ID)
    || Boolean(process.env.DEPLOY_PRIME_URL)
}

function decryptStore(encoded) {
  const payload = JSON.parse(encoded)
  const decipher = crypto.createDecipheriv(
    algorithm,
    deriveKey(Buffer.from(payload.salt, 'base64')),
    Buffer.from(payload.iv, 'base64'),
  )
  decipher.setAuthTag(Buffer.from(payload.tag, 'base64'))
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.data, 'base64')),
    decipher.final(),
  ]).toString('utf8')
  const parsed = JSON.parse(plaintext)
  return parsed && typeof parsed === 'object' ? parsed : {}
}

function encryptStore(store) {
  const salt = crypto.randomBytes(saltLength)
  const iv = crypto.randomBytes(ivLength)
  const cipher = crypto.createCipheriv(algorithm, deriveKey(salt), iv)
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(store), 'utf8')),
    cipher.final(),
  ])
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
  if (useNetlifyBlobs()) {
    const store = getStore(blobStoreName)
    const encoded = await store.get(blobKey)
    return encoded ? decryptStore(encoded) : {}
  }

  try {
    return decryptStore(await fs.readFile(secretsFile, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    throw error
  }
}

async function writeStore(store) {
  const encoded = encryptStore(store)
  if (useNetlifyBlobs()) {
    const blobStore = getStore(blobStoreName)
    await blobStore.set(blobKey, encoded, { metadata: { encrypted: true, version: 1 } })
    return
  }

  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(secretsFile, encoded, { mode: 0o600 })
}

export async function listTikTokConnections() {
  const store = await readStore()
  return Object.values(store).map(connection => ({
    shopId: connection.shopId || '',
    shopName: connection.shopName || '',
    sellerName: connection.sellerName || '',
    scopes: connection.scopes || [],
    expiresAt: connection.expiresAt || 0,
    connectedAt: connection.connectedAt || '',
  }))
}

export async function saveTikTokConnection(connection) {
  const store = await readStore()
  const key = String(connection.shopId || connection.openId || crypto.createHash('sha256').update(connection.accessToken || crypto.randomUUID()).digest('hex')).slice(0, 160)
  store[key] = connection
  await writeStore(store)
  return key
}

export async function getTikTokConnection(key) {
  const store = await readStore()
  return store[key] || null
}

export async function getLatestTikTokConnection() {
  const store = await readStore()
  const connections = Object.values(store)
  return connections.sort((a, b) => String(b.connectedAt || '').localeCompare(String(a.connectedAt || '')))[0] || null
}

export async function updateTikTokConnection(key, patch) {
  const store = await readStore()
  if (!store[key]) return null
  store[key] = { ...store[key], ...patch }
  await writeStore(store)
  return store[key]
}

export async function removeTikTokConnection(key) {
  const store = await readStore()
  delete store[key]
  await writeStore(store)
}
