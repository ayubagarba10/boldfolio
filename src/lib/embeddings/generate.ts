import { OpenAIProvider } from '@/lib/llm/openai'

const embeddingProvider = new OpenAIProvider(process.env.OPENAI_API_KEY ?? '')

export async function generateEmbedding(text: string): Promise<number[]> {
  const cleanText = text.trim().replace(/\s+/g, ' ')
  return embeddingProvider.generateEmbedding(cleanText)
}

export async function generateKBEmbedding(title: string, description: string): Promise<number[]> {
  return generateEmbedding(`${title}: ${description}`)
}
