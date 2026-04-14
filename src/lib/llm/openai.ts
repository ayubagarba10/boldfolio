import OpenAI from 'openai'
import type { LLMProvider, LLMCompletionOptions, LLMCompletionResult, LLMStreamOptions } from './types'

export class OpenAIProvider implements LLMProvider {
  name = 'gpt4'
  private client: OpenAI
  private model = 'gpt-4o'

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey })
  }

  async complete(options: LLMCompletionOptions): Promise<LLMCompletionResult> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: options.maxTokens ?? 4000,
      temperature: options.temperature ?? 0.7,
      response_format: options.responseFormat === 'json' ? { type: 'json_object' } : undefined,
      messages: options.messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
    })

    return {
      content: response.choices[0].message.content ?? '',
      model: this.model,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
      },
    }
  }

  async stream(options: LLMStreamOptions): Promise<ReadableStream<string>> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: options.maxTokens ?? 4000,
      temperature: options.temperature ?? 0.7,
      stream: true,
      messages: options.messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
    })

    return new ReadableStream<string>({
      async start(controller) {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content
          if (delta) controller.enqueue(delta)
        }
        controller.close()
      },
    })
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const response = await this.client.embeddings.create({
      model: process.env.EMBEDDING_MODEL ?? 'text-embedding-3-small',
      input: text,
    })
    return response.data[0].embedding
  }
}
