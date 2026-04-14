export interface LLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LLMCompletionOptions {
  messages: LLMMessage[]
  temperature?: number
  maxTokens?: number
  responseFormat?: 'text' | 'json'
}

export interface LLMStreamOptions extends LLMCompletionOptions {
  onToken?: (token: string) => void
}

export interface LLMCompletionResult {
  content: string
  model: string
  usage: {
    promptTokens: number
    completionTokens: number
  }
}

export interface LLMProvider {
  name: string
  complete(options: LLMCompletionOptions): Promise<LLMCompletionResult>
  stream(options: LLMStreamOptions): Promise<ReadableStream<string>>
  generateEmbedding(text: string): Promise<number[]>
}
