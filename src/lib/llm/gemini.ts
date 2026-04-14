import { GoogleGenerativeAI } from '@google/generative-ai'
import type { LLMProvider, LLMCompletionOptions, LLMCompletionResult, LLMStreamOptions } from './types'

export class GeminiProvider implements LLMProvider {
  name = 'gemini'
  private client: GoogleGenerativeAI
  private modelName = 'gemini-1.5-pro'

  constructor(apiKey: string) {
    this.client = new GoogleGenerativeAI(apiKey)
  }

  private buildPrompt(messages: LLMCompletionOptions['messages']) {
    const systemMessage = messages.find(m => m.role === 'system')
    const conversationMessages = messages.filter(m => m.role !== 'system')
    return { systemMessage, conversationMessages }
  }

  async complete(options: LLMCompletionOptions): Promise<LLMCompletionResult> {
    const { systemMessage, conversationMessages } = this.buildPrompt(options.messages)
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: systemMessage?.content,
    })

    const history = conversationMessages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))

    const lastMessage = conversationMessages[conversationMessages.length - 1]
    const chat = model.startChat({ history })
    const result = await chat.sendMessage(lastMessage?.content ?? '')
    const content = result.response.text()

    return {
      content,
      model: this.modelName,
      usage: { promptTokens: 0, completionTokens: 0 },
    }
  }

  async stream(options: LLMStreamOptions): Promise<ReadableStream<string>> {
    const { systemMessage, conversationMessages } = this.buildPrompt(options.messages)
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: systemMessage?.content,
    })

    const history = conversationMessages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))

    const lastMessage = conversationMessages[conversationMessages.length - 1]
    const chat = model.startChat({ history })

    return new ReadableStream<string>({
      async start(controller) {
        const result = await chat.sendMessageStream(lastMessage?.content ?? '')
        for await (const chunk of result.stream) {
          const text = chunk.text()
          if (text) controller.enqueue(text)
        }
        controller.close()
      },
    })
  }

  async generateEmbedding(text: string): Promise<number[]> {
    // Always use OpenAI for consistent 1536-dim vectors
    const { OpenAIProvider } = await import('./openai')
    const openai = new OpenAIProvider(process.env.OPENAI_API_KEY!)
    return openai.generateEmbedding(text)
  }
}
