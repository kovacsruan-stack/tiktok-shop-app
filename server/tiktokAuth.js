import crypto from 'node:crypto'
import { getLatestTikTokConnection, listTikTokConnections, saveTikTokConnection, updateTikTokConnection } from './tiktokAuthStore.js'

const AUTH_BASE_URL = 'https://services.tiktokshop.com/open/authorize'
const TOKEN_URL = 'https://auth.tiktok-shops.com/api/v2/token/get'
const REFRESH_URL = 'https://auth.tiktok-shops.com/api/v2/token/refresh'

function getConfig() {
  const appKey = String(process.env.TIKTOK_SHOP_APP_KEY || '').trim()
  const appSecret = String(process.env.TIKTOK_SHOP_APP_SECRET || '').trim()
  const redirectUrl = String(process.env.TIKTOK_SHOP_REDIRECT_URL || '').trim()
  if (!appKey || !appSecret) {
    const error = new Error('Configure TIKTOK_SHOP_APP_KEY e TIKTOK_SHOP_APP_SECRET no servidor.')
    error.status = 500
    error.code = 'TIKTOK_APP_CREDENTIALS_MISSING'
    throw error
  }
  if (!redirectUrl) {
    const error = new Error('Configure TIKTOK_SHOP_REDIRECT_URL no servidor.')
    error.status = 500
    error.code = 'TIKTOK_REDIRECT_URL_MISSING'
    throw error
  }
  return { appKey, appSecret, redirectUrl }
}

function createState(appSecret) {
  const nonce = crypto.randomBytes(24).toString('hex')
  const issuedAt = Date.now().toString()
  const payload = `${issuedAt}.${nonce}`
  const signature = crypto.createHmac('sha256', appSecret).update(payload).digest('hex')
  return `${payload}.${signature}`
}

function validateState(state, appSecret) {
  const [issuedAt, nonce, signature] = String(state || '').split('.')
  if (!issuedAt || !nonce || !signature) return false
  const payload = `${issuedAt}.${nonce}`
  const expected = crypto.createHmac('sha256', appSecret).update(payload).digest('hex')
  const age = Date.now() - Number(issuedAt)
  if (!Number.isFinite(age) || age < 0 || age > 10 * 60 * 1000) return false
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
}

export function buildTikTokAuthorizationUrl() {
  const { appKey, appSecret, redirectUrl } = getConfig()
  const state = createState(appSecret)
  const url = new URL(AUTH_BASE_URL)
  url.searchParams.set('service_id', appKey)
  url.searchParams.set('redirect_uri', redirectUrl)
  url.searchParams.set('state', state)
  return { url: url.toString(), state }
}

async function exchangeCode(authCode) {
  const { appKey, appSecret } = getConfig()
  const url = new URL(TOKEN_URL)
  url.searchParams.set('app_key', appKey)
  url.searchParams.set('app_secret', appSecret)
  url.searchParams.set('auth_code', authCode)
  url.searchParams.set('grant_type', 'authorized_code')

  const response = await fetch(url, { method: 'GET' })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.code) {
    const error = new Error(payload.message || 'TikTok Shop rejeitou o código de autorização.')
    error.status = response.status || 400
    error.code = 'TIKTOK_TOKEN_EXCHANGE_FAILED'
    throw error
  }
  return payload.data || payload
}

export async function handleTikTokCallback({ code, state, error: authError } = {}) {
  const { appSecret } = getConfig()
  if (authError) {
    const error = new Error(`Autorização TikTok Shop recusada: ${authError}`)
    error.status = 400
    error.code = 'TIKTOK_AUTH_DENIED'
    throw error
  }
  if (!validateState(state, appSecret)) {
    const error = new Error('State inválido ou expirado.')
    error.status = 400
    error.code = 'TIKTOK_INVALID_STATE'
    throw error
  }
  if (!code) {
    const error = new Error('Código de autorização não recebido.')
    error.status = 400
    error.code = 'TIKTOK_AUTH_CODE_MISSING'
    throw error
  }

  const tokenData = await exchangeCode(code)
  const accessToken = String(tokenData.access_token || '').trim()
  const refreshToken = String(tokenData.refresh_token || '').trim()
  if (!accessToken || !refreshToken) {
    const error = new Error('TikTok Shop não retornou os tokens esperados.')
    error.status = 502
    error.code = 'TIKTOK_TOKEN_RESPONSE_INVALID'
    throw error
  }

  const connection = {
    shopId: tokenData.shop_id || '',
    shopName: tokenData.shop_name || '',
    sellerName: tokenData.seller_name || '',
    openId: tokenData.open_id || '',
    accessToken,
    refreshToken,
    scopes: tokenData.granted_scopes || tokenData.scope || [],
    expiresAt: Date.now() + Math.max(0, Number(tokenData.access_token_expire_in || 0) - 60) * 1000,
    refreshExpiresAt: Date.now() + Math.max(0, Number(tokenData.refresh_token_expire_in || 0) - 60) * 1000,
    connectedAt: new Date().toISOString(),
  }

  const connectionKey = await saveTikTokConnection(connection)
  return { connectionKey, connection }
}

async function refreshConnection(connection) {
  const { appKey, appSecret } = getConfig()
  const url = new URL(REFRESH_URL)
  url.searchParams.set('app_key', appKey)
  url.searchParams.set('app_secret', appSecret)
  url.searchParams.set('refresh_token', connection.refreshToken)
  url.searchParams.set('grant_type', 'refresh_token')

  const response = await fetch(url, { method: 'GET' })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.code) {
    const error = new Error(payload.message || 'Não foi possível renovar o token do TikTok Shop.')
    error.status = response.status || 400
    error.code = 'TIKTOK_TOKEN_REFRESH_FAILED'
    throw error
  }

  const data = payload.data || payload
  return {
    accessToken: data.access_token || connection.accessToken,
    refreshToken: data.refresh_token || connection.refreshToken,
    expiresAt: Date.now() + Math.max(0, Number(data.access_token_expire_in || 0) - 60) * 1000,
    refreshExpiresAt: Date.now() + Math.max(0, Number(data.refresh_token_expire_in || 0) - 60) * 1000,
  }
}

export async function getTikTokConnectionStatus() {
  const connections = await listTikTokConnections()
  return connections.map(connection => ({
    ...connection,
    connected: Boolean(connection.shopId || connection.shopName || connection.sellerName),
    expired: Number(connection.expiresAt || 0) > 0 && Number(connection.expiresAt) <= Date.now(),
  }))
}

export async function getValidTikTokConnection() {
  const connection = await getLatestTikTokConnection()
  if (!connection) return null
  if (Number(connection.expiresAt || 0) > Date.now() + 60_000) return connection

  const refreshed = await refreshConnection(connection)
  const key = String(connection.shopId || connection.openId || '')
  if (!key) return { ...connection, ...refreshed }
  const updated = await updateTikTokConnection(key, refreshed)
  return updated || { ...connection, ...refreshed }
}
