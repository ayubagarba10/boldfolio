import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let { data: profile } = await supabase
    .from('user_profiles')
    .select('id, name, personality_type, career_objective, strengths, communication_style, preferred_llm, onboarding_completed, created_at')
    .eq('id', user.id)
    .single()

  if (!profile) {
    const { data: newProfile } = await supabase
      .from('user_profiles')
      .insert({ id: user.id, name: user.user_metadata?.name ?? '' })
      .select()
      .single()
    profile = newProfile
  }

  return NextResponse.json({ profile, email: user.email })
}

export async function PUT(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const allowed = ['name', 'personality_type', 'career_objective', 'strengths', 'weaknesses', 'fears', 'communication_style', 'preferred_llm', 'user_api_keys']
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
  for (const key of allowed) {
    if (key in body) update[key] = body[key]
  }

  const { data: profile, error } = await supabase
    .from('user_profiles')
    .upsert({ id: user.id, ...update })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ profile })
}
