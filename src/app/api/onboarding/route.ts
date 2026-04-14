import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { ONBOARDING_QUESTIONS } from '@/types/onboarding'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { answers } = await request.json() as { answers: Record<string, string> }

  // Build onboarding_responses rows
  const responses = ONBOARDING_QUESTIONS
    .filter(q => answers[q.key]?.trim())
    .map(q => ({
      user_id: user.id,
      question_key: q.key,
      question_text: q.text,
      response_text: answers[q.key].trim(),
    }))

  const { error: responsesError } = await supabase
    .from('onboarding_responses')
    .upsert(responses, { onConflict: 'user_id,question_key' })

  if (responsesError) {
    return NextResponse.json({ error: responsesError.message }, { status: 500 })
  }

  // Update user profile with structured fields
  const profileUpdate: Record<string, unknown> = {
    onboarding_completed: true,
    updated_at: new Date().toISOString(),
  }

  if (answers.career_objective) profileUpdate.career_objective = answers.career_objective
  if (answers.personality_type && answers.personality_type !== 'skip') {
    profileUpdate.personality_type = answers.personality_type
  }
  if (answers.communication_style) profileUpdate.communication_style = answers.communication_style
  if (answers.strengths) {
    profileUpdate.strengths = answers.strengths.split(/[,\n]/).map((s: string) => s.trim()).filter(Boolean)
  }
  if (answers.weaknesses) {
    profileUpdate.weaknesses = [answers.weaknesses.trim()]
  }
  if (answers.fears) {
    profileUpdate.fears = answers.fears.split(/[,\n]/).map((s: string) => s.trim()).filter(Boolean)
  }

  const { error: profileError } = await supabase
    .from('user_profiles')
    .update(profileUpdate)
    .eq('id', user.id)

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
