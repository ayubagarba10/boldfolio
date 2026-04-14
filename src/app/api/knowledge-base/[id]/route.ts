import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateKBEmbedding } from '@/lib/embeddings/generate'

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { title, description, type, attachment_url, metadata } = body

  let embedding: number[] | null = null
  if (title || description) {
    try {
      embedding = await generateKBEmbedding(title ?? '', description ?? '')
    } catch { /* non-fatal */ }
  }

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (title !== undefined) update.title = title
  if (description !== undefined) update.description = description
  if (type !== undefined) update.type = type
  if (attachment_url !== undefined) update.attachment_url = attachment_url
  if (metadata !== undefined) update.metadata = metadata
  if (embedding) update.embedding_vector = embedding

  const { data: item, error } = await supabase
    .from('knowledge_base_items')
    .update(update)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ item })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase
    .from('knowledge_base_items')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
