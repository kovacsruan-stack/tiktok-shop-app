import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { hasRedis, redisDelete, redisGet, redisSet } from './redisStore.js'

const dataDir = path.resolve(process.env.PROVIDER_SECRET_DATA_DIR || '.data')
const filePath = path.join(dataDir, 'provider-secrets.enc')
const algorithm = 'aes-256-gcm'
const redisPrefix = 'achados-em-1-min:provider-secret:'
const providers = ['openai', 'google']

function getSecretKey() {
  const raw = process.env.PROVIDER_SECRET_KEY
  if (!raw || raw.length < 32) throw Object.assign(new Error('PROVIDER_SECRET_KEY não configurada ou muito curta.'), { status: 500, code: 'PROVIDER_SECRET_KEY_MISSING' })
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

async function readFileStore() {
  try { return decryptValue(await fs.readFile(filePath, 'utf8')) } catch (error) { if (error?.code === 'ENOENT') return {}; throw error }
}
async function writeFileStore(store) { await fs.mkdir(dataDir, { recursive: true }); await fs.writeFile(filePath, encryptValue(store), 'utf8') }
function envKeyForProvider(providerId) { if (providerId === 'openai') return String(process.env.OPENAI_API_KEY || '').trim(); if (providerId === 'google') return String(process.env.GEMINI_API_KEY || '').trim(); return '' }

async function getStoredProvider(providerId) {
  if (hasRedis()) {
    const payload = await redisGet(`${redisPrefix}${providerId}`)
    if (payload) return decryptValue(payload)
    const local = (await readFileStore())[providerId] || null
    if (local) await redisSet(`${redisPrefix}${providerId}`, encryptValue(local)).catch(() => {})
    return local
  }
  return (await readFileStore())[providerId] || null
}
async function setStoredProvider(providerId, value) {
  if (hasRedis()) return redisSet(`${redisPrefix}${providerId}`, encryptValue(value))
  const store = await readFileStore(); store[providerId] = value; return writeFileStore(store)
}
async function deleteStoredProvider(providerId) {
  if (hasRedis()) return redisDelete(`${redisPrefix}${providerId}`)
  const store = await readFileStore(); delete store[providerId]; return writeFileStore(store)
}

async function validateProviderKey(providerId, apiKey) {
  const url = providerId === 'openai'
    ? 'https://api.openai.com/v1/models'
    : 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1'
  const headers = providerId === 'openai'
    ? { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' }
    : { 'x-goog-api-key': apiKey, Accept: 'application/json' }
  let response
  try { response = await fetch(url, { headers }) } catch (error) { throw Object.assign(new Error(`Não foi possível validar a API Key: ${error.message || 'falha de rede'}`), { status: 502, code: 'PROVIDER_VALIDATION_FAILED' }) }
  if (response.ok) return true
  let message = `Provider respondeu HTTP ${response.status}.`
  try { const payload = await response.json(); message = payload?.error?.message || message } catch {}
  throw Object.assign(new Error(message), { status: response.status, code: 'PROVIDER_AUTH_ERROR' })
}

export async function listProviderSecrets() {
  const envKeys = { openai: envKeyForProvider('openai'), google: envKeyForProvider('google') }
  const stored = await Promise.all(providers.map(async id => [id, await getStoredProvider(id)]))
  const storedByProvider = Object.fromEntries(stored)
  const storedSource = hasRedis() ? 'encrypted-redis' : 'encrypted-store'
  return providers.map(id => ({ id, configured: Boolean(envKeys[id] || storedByProvider[id]?.key), updatedAt: storedByProvider[id]?.updatedAt || null, source: envKeys[id] ? 'environment' : (storedByProvider[id]?.key ? storedSource : 'none') }))
}
export async function getProviderSecret(providerId) { return envKeyForProvider(providerId) || (await getStoredProvider(providerId))?.key || null }
export async function setProviderSecret(providerId, key) {
  if (!providers.includes(providerId)) throw new Error('Provider não suportado.')
  const normalizedKey = String(key || '').trim()
  if (!normalizedKey) throw Object.assign(new Error('API Key ausente.'), { status: 400, code: 'PROVIDER_KEY_MISSING' })
  await validateProviderKey(providerId, normalizedKey)
  return setStoredProvider(providerId, { key: normalizedKey, updatedAt: new Date().toISOString() })
}
export async function deleteProviderSecret(providerId) { if (!providers.includes(providerId)) throw new Error('Provider não suportado.'); return deleteStoredProvider(providerId) }
