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
    .select('id, topic, title, updated_at, related_resume_id, job_target_id')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  return NextResponse.json({ conversations: data ?? [] })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { topic, related_resume_id, initial_message, job_target_id } = body

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  // Fetch related resume context if provided (general resume context)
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

  // Build structured job-context snapshot when job_target_id is provided
  // This snapshot is stored in the DB so every follow-up message can re-inject it
  let jobContextSnapshot: Record<string, unknown> | null = null
  let jobContextString = ''

  if (job_target_id) {
    const { data: jobTarget } = await supabase
      .from('job_targets')
      .select('job_title, company_name, parsed_requirements, job_description_text')
      .eq('id', job_target_id)
      .eq('user_id', user.id)
      .single()

    if (jobTarget) {
      const reqs = jobTarget.parsed_requirements as Record<string, unknown> | null
      const requiredSkills = (reqs?.required_skills as string[]) ?? []
      const niceToHave = (reqs?.nice_to_have as string[]) ?? []
      const responsibilities = (reqs?.responsibilities as string[]) ?? []
      const keywords = (reqs?.keywords as string[]) ?? []
      const expLevel = reqs?.experience_level ? String(reqs.experience_level) : 'not specified'

      // Fetch the most recent completed resume for this job target
      const { data: resumeWithId } = await supabase
        .from('generated_resumes')
        .select('id, overall_confidence_score, section_confidence_scores')
        .eq('job_target_id', job_target_id)
        .eq('user_id', user.id)
        .eq('generation_status', 'completed')
        .order('generated_at', { ascending: false })
        .limit(1)
        .single()

      let identifiedGaps: Array<{ gap: string; severity: string }> = []
      let reframingSuggestions: unknown[] = []
      let actionableAdvice: unknown[] = []
      let overallScore: number | null = null
      let sectionScores: Record<string, number> | null = null

      if (resumeWithId) {
        overallScore = resumeWithId.overall_confidence_score
        sectionScores = resumeWithId.section_confidence_scores as Record<string, number> | null

        const { data: gapAnalysis } = await supabase
          .from('gap_analyses')
          .select('identified_gaps, reframing_suggestions, actionable_advice')
          .eq('generated_resume_id', resumeWithId.id)
          .single()

        if (gapAnalysis) {
          identifiedGaps = (gapAnalysis.identified_gaps as Array<{ gap: string; severity: string }>) ?? []
          reframingSuggestions = (gapAnalysis.reframing_suggestions as unknown[]) ?? []
          actionableAdvice = (gapAnalysis.actionable_advice as unknown[]) ?? []
        }
      }

      // Build the structured snapshot — stored in DB, re-used on every follow-up
      jobContextSnapshot = {
        job_title: jobTarget.job_title,
        company_name: jobTarget.company_name,
        job_description_text: jobTarget.job_description_text,
        required_skills: requiredSkills,
        nice_to_have: niceToHave,
        responsibilities,
        keywords,
        experience_level: expLevel,
        overall_confidence_score: overallScore,
        section_confidence_scores: sectionScores,
        identified_gaps: identifiedGaps,
        reframing_suggestions: reframingSuggestions,
        actionable_advice: actionableAdvice,
      }

      // Build a rich plain-text version for injection into the AI prompt
      jobContextString = buildJobContextString(jobContextSnapshot)
    }
  }

  const systemPrompt = buildMentorSystemPrompt(profile, resumeContext, jobContextString)
  const topicContext = buildMentorTopicPrompt(topic as MentorTopic, jobContextSnapshot)

  const userMessage = initial_message ?? `I want coaching on: ${topic}`

  const llm = getLLMProvider(profile.preferred_llm, profile.user_api_keys as Record<string, string> ?? {})
  let aiResponse = ''
  try {
    const result = await llm.complete({
      messages: [
        { role: 'system', content: `${systemPrompt}\n\n${topicContext}` },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      maxTokens: 1200,
    })
    aiResponse = result.content
  } catch (e) {
    aiResponse = "I'm here to help with your career coaching. What would you like to explore in this session?"
  }

  const messages = [
    { role: 'user', content: userMessage, timestamp: new Date().toISOString() },
    { role: 'assistant', content: aiResponse, timestamp: new Date().toISOString() },
  ]

  const title = `${(topic as string).replace(/_/g, ' ')} — ${new Date().toLocaleDateString()}`

  const baseInsert = {
    user_id: user.id,
    topic: topic ?? 'general_advice',
    title,
    messages,
    related_resume_id: related_resume_id ?? null,
    job_target_id: job_target_id ?? null,
  }

  // Try inserting with job_context_snapshot first.
  // If the migration hasn't been run yet and the column is missing, fall back
  // to inserting without it so conversations still get saved.
  let conversation: Record<string, unknown> | null = null
  if (jobContextSnapshot) {
    const { data, error } = await supabase
      .from('mentor_conversations')
      .insert({ ...baseInsert, job_context_snapshot: jobContextSnapshot })
      .select()
      .single()
    if (!error) {
      conversation = data
    } else if (!error.message.includes('job_context_snapshot')) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    // If error is about missing column, fall through to retry without snapshot
  }

  if (!conversation) {
    const { data, error } = await supabase
      .from('mentor_conversations')
      .insert(baseInsert)
      .select()
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    conversation = data
  }

  return NextResponse.json({ conversation }, { status: 201 })
}

/**
 * Converts the structured job context snapshot into a rich plain-text block
 * that gets injected into the AI system prompt on every message.
 */
export function buildJobContextString(snapshot: Record<string, unknown>): string {
  const lines: string[] = []

  lines.push(`## TARGET JOB THIS SESSION IS FOR`)
  lines.push(`Role: ${snapshot.job_title} at ${snapshot.company_name}`)
  lines.push(`Experience Level Required: ${snapshot.experience_level}`)

  const required = snapshot.required_skills as string[]
  if (required?.length) lines.push(`Required Skills: ${required.join(', ')}`)

  const nice = snapshot.nice_to_have as string[]
  if (nice?.length) lines.push(`Nice to Have: ${nice.join(', ')}`)

  const responsibilities = snapshot.responsibilities as string[]
  if (responsibilities?.length) {
    lines.push(`Key Responsibilities:`)
    responsibilities.slice(0, 6).forEach(r => lines.push(`  - ${r}`))
  }

  const keywords = snapshot.keywords as string[]
  if (keywords?.length) lines.push(`Job Keywords: ${keywords.join(', ')}`)

  const jd = snapshot.job_description_text as string
  if (jd) {
    lines.push(`\nJob Description Excerpt (first 800 chars):`)
    lines.push(jd.slice(0, 800))
  }

  const overall = snapshot.overall_confidence_score as number | null
  const sections = snapshot.section_confidence_scores as Record<string, number> | null
  if (overall !== null && overall !== undefined) {
    lines.push(`\n## CANDIDATE'S RESUME MATCH FOR THIS ROLE`)
    lines.push(`Overall match score: ${Math.round(overall)}%`)
    if (sections) {
      lines.push(`Section scores:`)
      Object.entries(sections).forEach(([k, v]) => lines.push(`  ${k}: ${Math.round(v)}%`))
    }
  }

  const gaps = snapshot.identified_gaps as Array<{ gap: string; severity: string }> | null
  if (gaps?.length) {
    lines.push(`\n## IDENTIFIED GAPS FOR THIS ROLE (from gap analysis)`)
    gaps.slice(0, 8).forEach(g => lines.push(`  - [${g.severity}] ${g.gap}`))
  }

  const advice = snapshot.actionable_advice as Array<{ advice?: string; action?: string }> | null
  if (advice?.length) {
    lines.push(`\n## ACTIONABLE ADVICE ALREADY IDENTIFIED`)
    advice.slice(0, 5).forEach(a => {
      const text = a.advice ?? a.action ?? JSON.stringify(a)
      lines.push(`  - ${text}`)
    })
  }

  return lines.join('\n')
}
