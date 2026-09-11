import { describe, expect, it } from 'vitest'
import fs from 'node:fs/promises'

const sourcePath = new URL('./imageServer.js', import.meta.url)

describe('image server security headers integration', () => {
  it('uses the shared helper in response paths', async () => {
    const source = await fs.readFile(sourcePath, 'utf8')
    expect(source).toContain("import { securityHeaders } from './securityHeaders.js'")
    expect(source).toContain("response.writeHead(status, securityHeaders({ contentType: 'application/json; charset=utf-8' }))")
    expect(source).toContain('function sendFile(response, filePath)')
    expect(source).toContain('securityHeaders({')
  })
})
