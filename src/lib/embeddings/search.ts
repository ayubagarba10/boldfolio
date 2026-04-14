import { createClient } from '@/lib/supabase/server'
import { generateEmbedding } from './generate'

export interface KBSearchResult {
  id: string
  title: string
  description: string
  type: string
  similarity: number
}

export async function searchKnowledgeBase(
  userId: string,
  query: string,
  limit = 10
): Promise<KBSearchResult[]> {
  const supabase = await createClient()
  const queryEmbedding = await generateEmbedding(query)

  // pgvector cosine similarity search
  const { data, error } = await supabase.rpc('search_knowledge_base', {
    p_user_id: userId,
    p_query_embedding: queryEmbedding,
    p_limit: limit,
  })

  if (error) {
    console.error('KB search error:', error)
    return []
  }

  return data ?? []
}
