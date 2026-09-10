export function createPromptVersion({
  templateId,
  version = 1,
  variables = {},
  renderedPrompt = '',
  provider = 'openai',
}) {
  return {
    templateId,
    version,
    variables,
    renderedPrompt,
    provider,
  }
}
