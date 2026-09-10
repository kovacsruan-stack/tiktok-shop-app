/* global process, Buffer */

import http from 'node:http'

const port = Number(process.env.PORT || 8787)
const apiKey = process.env.OPENAI_API_KEY

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(payload))
}

async function generateImage(concept) {
  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-image-2',
      prompt: concept.prompt,
      size: '1024x1536',
      quality: 'medium',
      n: 1,
    }),
  })

  if (!response.ok) {
    throw new Error(await response.text())
  }

  const data = await response.json()
  const item = data?.data?.[0]

  return {
    id: `${concept.id}-generated`,
    conceptId: concept.id,
    status: 'generated',
    url: item?.url || '',
    b64Json: item?.b64_json || null,
    prompt: concept.prompt,
    provider: 'openai',
  }
}

const server = http.createServer(async (request, response) => {
  if (request.method !== 'POST' || request.url !== '/api/images/generate') {
    return sendJson(response, 404, { error: 'Rota não encontrada.' })
  }

  if (!apiKey) {
    return sendJson(response, 500, { error: 'OPENAI_API_KEY não configurada no servidor.' })
  }

  try {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    const concepts = Array.isArray(body?.concepts) ? body.concepts : []
    const images = await Promise.all(concepts.map(generateImage))
    return sendJson(response, 200, { images })
  } catch (error) {
    return sendJson(response, 500, { error: error.message || 'Erro ao gerar imagens.' })
  }
})

server.listen(port, () => {
  console.log(`Image API running on http://localhost:${port}`)
})
