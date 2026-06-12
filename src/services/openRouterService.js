const OPENROUTER_BASE = 'https://openrouter.ai/api/v1/chat/completions'

const MODELS = {
  1: 'deepseek/deepseek-chat',
  2: 'anthropic/claude-3.5-sonnet',
  3: 'anthropic/claude-3.5-sonnet',
  fallback: 'deepseek/deepseek-chat',
}

export function getModelForPhase(phase) {
  return MODELS[phase] || MODELS.fallback
}

export async function streamCompletion({ messages, phase, onToken, onComplete, onError }) {
  const model = getModelForPhase(phase)
  const key = import.meta.env.VITE_OPENROUTER_KEY

  if (!key || key === 'your_openrouter_key_here') {
    onError(new Error('OPENROUTER_KEY_MISSING'))
    return
  }

  const attemptStream = async (modelToUse) => {
    const response = await fetch(OPENROUTER_BASE, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://promptedbythestars.com',
        'X-Title': 'Prompted by the Stars',
      },
      body: JSON.stringify({ model: modelToUse, messages, stream: true }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new Error(`API error ${response.status}: ${errText}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullText = ''
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data: ')) continue
        const data = trimmed.slice(6)
        if (data === '[DONE]') continue

        try {
          const parsed = JSON.parse(data)
          const token = parsed.choices?.[0]?.delta?.content ?? ''
          if (token) {
            fullText += token
            onToken(token)
          }
        } catch {
          // skip malformed SSE chunks
        }
      }
    }

    return fullText
  }

  try {
    const fullText = await attemptStream(model)
    onComplete(fullText)
  } catch (err) {
    // Try fallback model if primary failed
    if (model !== MODELS.fallback) {
      try {
        const fullText = await attemptStream(MODELS.fallback)
        onComplete(fullText)
      } catch (fallbackErr) {
        onError(fallbackErr)
      }
    } else {
      onError(err)
    }
  }
}
