import type { LLMProvider, LLMCompletionOptions, LLMCompletionResult, LLMStreamOptions } from './types'

// Perplexity uses an OpenAI-compatible API
export class PerplexityProvider implements LLMProvider {
  name = 'perplexity'
  private apiKey: string
  private model = 'llama-3.1-sonar-large-128k-online'
  private baseUrl = 'https://api.perplexity.ai'

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async complete(options: LLMCompletionOptions): Promise<LLMCompletionResult> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: options.maxTokens ?? 4000,
        temperature: options.temperature ?? 0.7,
        messages: options.messages.map(m => ({ role: m.role, content: m.content })),
      }),
    })

    if (!response.ok) {
      throw new Error(`Perplexity API error: ${response.statusText}`)
    }

    const data = await response.json()
    return {
      content: data.choices[0].message.content,
      model: this.model,
      usage: {
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
      },
    }
  }

  async stream(options: LLMStreamOptions): Promise<ReadableStream<string>> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: options.maxTokens ?? 4000,
        temperature: options.temperature ?? 0.7,
        stream: true,
        messages: options.messages.map(m => ({ role: m.role, content: m.content })),
      }),
    })

    if (!response.ok || !response.body) {
      throw new Error(`Perplexity API error: ${response.statusText}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    return new ReadableStream<string>({
      async start(controller) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value)
          const lines = chunk.split('\n').filter(l => l.startsWith('data: '))
          for (const line of lines) {
            const data = line.slice(6)
            if (data === '[DONE]') continue
            try {
              const parsed = JSON.parse(data)
              const delta = parsed.choices?.[0]?.delta?.content
              if (delta) controller.enqueue(delta)
            } catch {
              // skip malformed chunks
            }
          }
        }
        controller.close()
      },
    })
  }

  async generateEmbedding(text: string): Promise<number[]> {
    // Perplexity has no embedding endpoint — use OpenAI
    const { OpenAIProvider } = await import('./openai')
    const openai = new OpenAIProvider(process.env.OPENAI_API_KEY!)
    return openai.generateEmbedding(text)
  }
}
