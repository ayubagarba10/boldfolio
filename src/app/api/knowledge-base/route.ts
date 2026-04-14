import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateKBEmbedding } from '@/lib/embeddings/generate'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  let query = supabase
    .from('knowledge_base_items')
    .select('id, type, title, description, attachment_url, metadata, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (type) query = query.eq('type', type)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ items: data })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { type, title, description, attachment_url, metadata } = body

  if (!type || !title) {
    return NextResponse.json({ error: 'type and title are required' }, { status: 400 })
  }

  // Generate embedding vector
  let embedding: number[] | null = null
  try {
    embedding = await generateKBEmbedding(title, description ?? '')
  } catch (e) {
    console.error('Embedding error:', e)
    // Non-fatal: save without embedding
  }

  const { data: item, error } = await supabase
    .from('knowledge_base_items')
    .insert({
      user_id: user.id,
      type,
      title,
      description: description ?? '',
      attachment_url: attachment_url ?? null,
      metadata: metadata ?? {},
      embedding_vector: embedding,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ item }, { status: 201 })
}
