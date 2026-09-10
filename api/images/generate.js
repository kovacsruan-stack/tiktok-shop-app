/* global process */

export async function POST(request) {
  try {
    const body = await request.json()
    const concepts = Array.isArray(body?.concepts)
      ? body.concepts
      : []

    const apiKey = process.env.OPENAI_API_KEY

    if (!apiKey) {
      return Response.json(
        {
          error:
            'OPENAI_API_KEY não configurada no servidor.',
        },
        { status: 500 },
      )
    }

    if (!concepts.length) {
      return Response.json({
        images: [],
      })
    }

    const results = await Promise.all(
      concepts.map(async concept => {
        const response = await fetch(
          'https://api.openai.com/v1/images/generations',
          {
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
          },
        )

        if (!response.ok) {
          const errorText =
            await response.text()

          throw new Error(
            errorText ||
              'Falha no provider de imagens.',
          )
        }

        const data =
          await response.json()

        const item = data?.data?.[0]

        return {
          id: `${concept.id}-generated`,
          conceptId: concept.id,
          status: 'generated',
          url: item?.url || '',
          b64Json:
            item?.b64_json || null,
          prompt: concept.prompt,
          provider: 'openai',
        }
      }),
    )

    return Response.json({
      images: results,
    })
  } catch (error) {
    return Response.json(
      {
        error:
          error.message ||
          'Erro ao gerar imagens.',
      },
      { status: 500 },
    )
  }
}
