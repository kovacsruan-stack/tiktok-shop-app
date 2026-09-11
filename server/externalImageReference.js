import { fetchExternalImage } from './externalImageFetch.js'

const allowedMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp'])

function normalizeMimeType(value = '') {
  const normalized = String(value || '').toLowerCase()
  if (normalized.includes('jpeg')) return 'image/jpeg'
  if (normalized.includes('webp')) return 'image/webp'
  return 'image/png'
}

export async function fetchExternalImageReference(url, { maxBytes = 12 * 1024 * 1024, timeoutMs = 30000 } = {}) {
  const bytes = await fetchExternalImage(url, { maxBytes, timeoutMs })
  return {
    mimeType: 'image/png',
    data: bytes.toString('base64'),
    bytes,
  }
}

export { allowedMimeTypes, normalizeMimeType }
