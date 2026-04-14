import Anthropic from '@anthropic-ai/sdk'
import type { LLMProvider, LLMCompletionOptions, LLMCompletionResult, LLMStreamOptions } from './types'

export class ClaudeProvider implements LLMProvider {
  name = 'claude'
  private client: Anthropic
  private model = 'claude-sonnet-4-6'

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey })
  }

  async complete(options: LLMCompletionOptions): Promise<LLMCompletionResult> {
    const systemMessage = options.messages.find(m => m.role === 'system')
    const userMessages = options.messages.filter(m => m.role !== 'system')

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: options.maxTokens ?? 4000,
      temperature: options.temperature ?? 0.7,
      system: systemMessage?.content,
      messages: userMessages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    })

    const content = response.content[0].type === 'text' ? response.content[0].text : ''

    return {
      content,
      model: this.model,
      usage: {
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
      },
    }
  }

  async stream(options: LLMStreamOptions): Promise<ReadableStream<string>> {
    const systemMessage = options.messages.find(m => m.role === 'system')
    const userMessages = options.messages.filter(m => m.role !== 'system')

    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: options.maxTokens ?? 4000,
      temperature: options.temperature ?? 0.7,
      system: systemMessage?.content,
      messages: userMessages.map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    })

    return new ReadableStream<string>({
      async start(controller) {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(event.delta.text)
          }
        }
        controller.close()
      },
    })
  }

  async generateEmbedding(text: string): Promise<number[]> {
    // Claude has no embedding endpoint — delegate to OpenAI
    const { OpenAIProvider } = await import('./openai')
    const openai = new OpenAIProvider(process.env.OPENAI_API_KEY!)
    return openai.generateEmbedding(text)
  }
}
