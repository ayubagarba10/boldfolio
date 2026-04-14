import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getLLMProvider } from '@/lib/llm'
import { buildMentorSystemPrompt, buildMentorTopicPrompt } from '@/lib/prompts/mentor'
import type { MentorTopic } from '@/types/database'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabase
    .from('mentor_conversations')
    .select('id, topic, title, updated_at, related_resume_id')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  return NextResponse.json({ conversations: data ?? [] })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { topic, related_resume_id, initial_message } = body

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  // Fetch related resume context if provided
  let resumeContext = ''
  if (related_resume_id) {
    const { data: resume } = await supabase
      .from('generated_resumes')
      .select('resume_content, overall_confidence_score, job_targets(job_title, company_name)')
      .eq('id', related_resume_id)
      .eq('user_id', user.id)
      .single()
    if (resume) {
      const job = resume.job_targets as { job_title?: string; company_name?: string } | null
      resumeContext = `Target Role: ${job?.job_title} at ${job?.company_name}. Overall match: ${Math.round(resume.overall_confidence_score ?? 0)}%.`
    }
  }

  const systemPrompt = buildMentorSystemPrompt(profile, resumeContext)
  const topicContext = buildMentorTopicPrompt(topic as MentorTopic)

  const userMessage = initial_message ?? `I want coaching on: ${topic}`

  // Get initial AI response
  const llm = getLLMProvider(profile.preferred_llm, profile.user_api_keys as Record<string, string> ?? {})
  let aiResponse = ''
  try {
    const result = await llm.complete({
      messages: [
        { role: 'system', content: `${systemPrompt}\n\nFor this session: ${topicContext}` },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      maxTokens: 1000,
    })
    aiResponse = result.content
  } catch (e) {
    aiResponse = "I'm here to help with your career coaching. What would you like to explore in this session?"
  }

  const messages = [
    { role: 'user', content: userMessage, timestamp: new Date().toISOString() },
    { role: 'assistant', content: aiResponse, timestamp: new Date().toISOString() },
  ]

  // Generate a title from the first exchange
  const title = `${(topic as string).replace(/_/g, ' ')} — ${new Date().toLocaleDateString()}`

  const { data: conversation, error } = await supabase
    .from('mentor_conversations')
    .insert({
      user_id: user.id,
      topic: topic ?? 'general_advice',
      title,
      messages,
      related_resume_id: related_resume_id ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ conversation }, { status: 201 })
}
