import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getLLMProvider } from '@/lib/llm'
import { searchKnowledgeBase } from '@/lib/embeddings/search'
import { buildGapAnalysisPrompt } from '@/lib/prompts/gap-analysis'
import { buildResumeGenerationPrompt } from '@/lib/prompts/resume-generation'
import { buildCoverLetterPrompt } from '@/lib/prompts/cover-letter'
import { buildPersonalStatementPrompt } from '@/lib/prompts/personal-statement'
import { buildHonestyCheckPrompt } from '@/lib/prompts/honesty-check'
import { extractJSON } from '@/lib/utils/json-extract'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { cv_id, job_target_id, clarifying_answers, llm_preference, page_length_mode = 'AUTO', document_type = 'resume' } = body

  if (!job_target_id) {
    return NextResponse.json({ error: 'job_target_id is required' }, { status: 400 })
  }

  // Fetch all required data in parallel
  // CV: use provided cv_id, or auto-fetch the user's most recent active CV
  const [
    { data: profile },
    { data: cv },
    { data: jobTarget },
    { data: allKbItems },
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', user.id).single(),
    cv_id
      ? supabase.from('cvs').select('*').eq('id', cv_id).eq('user_id', user.id).single()
      : supabase.from('cvs').select('*').eq('user_id', user.id).eq('is_active', true).order('uploaded_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('job_targets').select('*').eq('id', job_target_id).eq('user_id', user.id).single(),
    supabase.from('knowledge_base_items').select('id, title, description, type').eq('user_id', user.id),
  ])

  if (!jobTarget) return NextResponse.json({ error: 'Job target not found' }, { status: 404 })
  if (!profile) return NextResponse.json({ error: 'Profile not found. Please complete your profile first.' }, { status: 404 })

  // Pre-flight: ensure job target has actual content to work with
  if (!jobTarget.job_description_text?.trim()) {
    return NextResponse.json(
      { error: 'Job target has no description. Please re-add the job with a full description.' },
      { status: 422 }
    )
  }

  let llm
  try {
    llm = getLLMProvider(
      llm_preference ?? profile.preferred_llm ?? 'claude',
      profile.user_api_keys as Record<string, string> ?? {}
    )
  } catch (e) {
    return NextResponse.json(
      { error: `AI provider not configured: ${(e as Error).message}` },
      { status: 503 }
    )
  }

  const jobRequirements = (jobTarget.parsed_requirements ?? {}) as Record<string, string[]>

  // Semantic search: find most relevant KB items for this job
  let relevantKbItems = allKbItems ?? []
  if ((allKbItems?.length ?? 0) > 0 && jobTarget.job_description_text) {
    try {
      const searchResults = await searchKnowledgeBase(
        user.id,
        `${jobTarget.job_title} ${jobTarget.job_description_text.slice(0, 500)}`,
        10
      )
      if (searchResults.length > 0) {
        const relevantIds = new Set(searchResults.map(r => r.id))
        relevantKbItems = allKbItems?.filter(i => relevantIds.has(i.id)) ?? []
        // If semantic search filtered too aggressively, include all
        if (relevantKbItems.length < 3) relevantKbItems = allKbItems ?? []
      }
    } catch {
      // Fall back to all KB items if semantic search fails
    }
  }

  // Step 1: Gap Analysis
  let gapAnalysis: Record<string, unknown> = {}
  try {
    const gapPrompt = buildGapAnalysisPrompt({
      profile,
      cv: cv ?? null,
      kbItems: relevantKbItems,
      jobRequirements,
      jobDescriptionText: jobTarget.job_description_text,
    })
    const gapResult = await llm.complete({
      messages: [
        { role: 'system', content: 'You are a career coach. Return valid JSON only.' },
        { role: 'user', content: gapPrompt },
      ],
      temperature: 0.3,
      responseFormat: 'json',
      maxTokens: 3000,
    })
    gapAnalysis = extractJSON(gapResult.content) as Record<string, unknown>
  } catch (e) {
    console.error('Gap analysis error:', e)
    gapAnalysis = { identified_gaps: [], clarifying_questions: [] }
  }

  // Step 2: If no clarifying answers provided and there are questions, return them
  const clarifyingQuestions = gapAnalysis.clarifying_questions as { key: string; question: string }[] ?? []
  if (!clarifying_answers && clarifyingQuestions.length > 0) {
    return NextResponse.json({
      status: 'needs_clarification',
      gap_analysis: gapAnalysis,
      clarifying_questions: clarifyingQuestions.slice(0, 5),
    })
  }

  // Step 3: Generate the tailored document (resume, cover letter, or personal statement)
  let resumeData: Record<string, unknown> = {}
  try {
    const sharedArgs = {
      profile,
      cv: cv ?? null,
      kbItems: relevantKbItems,
      jobTitle: jobTarget.job_title,
      companyName: jobTarget.company_name,
      jobRequirements,
      jobDescriptionText: jobTarget.job_description_text,
      gapAnalysis,
      clarifyingAnswers: clarifying_answers ?? [],
    }
    const generationPrompt =
      document_type === 'cover_letter'
        ? buildCoverLetterPrompt(sharedArgs)
        : document_type === 'personal_statement'
        ? buildPersonalStatementPrompt(sharedArgs)
        : buildResumeGenerationPrompt({ ...sharedArgs, pageLengthMode: page_length_mode })

    const systemMsg =
      document_type === 'cover_letter'
        ? 'You are an expert cover letter writer. Return valid JSON only.'
        : document_type === 'personal_statement'
        ? 'You are an expert personal statement writer. Return valid JSON only.'
        : 'You are an expert resume writer. Return valid JSON only.'

    const resumeResult = await llm.complete({
      messages: [
        { role: 'system', content: systemMsg },
        { role: 'user', content: generationPrompt },
      ],
      temperature: 0.4,
      responseFormat: 'json',
      maxTokens: 5000,
    })
    resumeData = extractJSON(resumeResult.content) as Record<string, unknown>
  } catch (e) {
    console.error('Resume generation error:', e)
    const message = e instanceof SyntaxError
      ? 'The AI returned an unexpected format. Please try again.'
      : `Resume generation failed: ${(e as Error).message ?? 'Unknown error. Please try again.'}`
    return NextResponse.json({ error: message }, { status: 500 })
  }

  // Step 3b: Parse [STRETCH] tags (resume only)
  const stretchFlags: { claim: string; section: string; flag: string; note: string }[] = []
  const resumeContent = document_type === 'resume'
    ? resumeData.resume_content as Record<string, unknown> | null
    : null
  if (resumeContent) {
    const experience = resumeContent.experience as { title?: string; company?: string; bullets?: string[] }[] | undefined
    if (Array.isArray(experience)) {
      experience.forEach(exp => {
        if (Array.isArray(exp.bullets)) {
          exp.bullets = exp.bullets.map((bullet: string) => {
            if (typeof bullet === 'string' && bullet.includes('[STRETCH]')) {
              const clean = bullet.replace(/\[STRETCH\]/g, '').trim()
              stretchFlags.push({
                claim: clean,
                section: 'experience',
                flag: 'stretch',
                note: 'Inferred from CV — verify you can speak to this in an interview',
              })
              return clean
            }
            return bullet
          })
        }
      })
    }
    const projects = resumeContent.projects as { name?: string; description?: string }[] | undefined
    if (Array.isArray(projects)) {
      projects.forEach(proj => {
        if (typeof proj.description === 'string' && proj.description.includes('[STRETCH]')) {
          const clean = proj.description.replace(/\[STRETCH\]/g, '').trim()
          stretchFlags.push({
            claim: clean,
            section: 'projects',
            flag: 'stretch',
            note: 'Inferred from CV — verify you can speak to this in an interview',
          })
          proj.description = clean
        }
      })
    }
  }

  // Step 4: Honesty check (resume only)
  let honestyFlags: unknown[] = []
  if (document_type === 'resume') {
    try {
      const honestyPrompt = buildHonestyCheckPrompt(
        resumeData.resume_content as Record<string, unknown> ?? {},
        relevantKbItems,
        cv?.raw_text ?? ''
      )
      const honestyResult = await llm.complete({
        messages: [
          { role: 'system', content: 'You are a resume ethics reviewer. Return valid JSON only.' },
          { role: 'user', content: honestyPrompt },
        ],
        temperature: 0.1,
        responseFormat: 'json',
        maxTokens: 2000,
      })
      const parsed = extractJSON(honestyResult.content) as Record<string, unknown>
      honestyFlags = parsed.flags as unknown[] ?? []
    } catch (e) {
      console.error('Honesty check error:', e)
    }
  }

  // Merge [STRETCH] flags parsed from resume content into honesty flags
  if (stretchFlags.length > 0) {
    honestyFlags = [...honestyFlags, ...stretchFlags]
  }

  // Step 5: Calculate overall confidence score
  const sectionScores = resumeData.section_confidence_scores as Record<string, number> ?? {}
  const scoreValues = Object.values(sectionScores).filter(v => typeof v === 'number')
  const overallScore = scoreValues.length > 0
    ? Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length)
    : null

  // LLM returns kb_items_used as titles; resolve them back to UUIDs for the UUID[] column
  const kbTitlesUsed = (resumeData.kb_items_used as string[]) ?? []
  const kbIdsUsed = kbTitlesUsed
    .map(title => relevantKbItems.find(item => item.title === title)?.id)
    .filter((id): id is string => typeof id === 'string')

  // Step 6: Save to database
  const { data: generatedResume, error: resumeError } = await supabase
    .from('generated_resumes')
    .insert({
      user_id: user.id,
      cv_id: cv?.id ?? cv_id ?? null,
      job_target_id,
      llm_used: llm_preference ?? profile.preferred_llm ?? 'claude',
      resume_content: document_type === 'cover_letter'
        ? (resumeData.cover_letter_content ?? {})
        : document_type === 'personal_statement'
        ? (resumeData.personal_statement_content ?? {})
        : (resumeData.resume_content ?? {}),
      explanation_of_choices: resumeData.explanation_of_choices ?? {},
      section_confidence_scores: sectionScores,
      honesty_check_flags: honestyFlags,
      overall_confidence_score: overallScore,
      kb_items_used: kbIdsUsed,
      page_length_mode,
      document_type,
      document_title: (resumeData.document_title as string) ?? null,
    })
    .select()
    .single()

  if (resumeError) {
    console.error('DB insert error:', resumeError)
    return NextResponse.json({ error: `Failed to save resume: ${resumeError.message}` }, { status: 500 })
  }

  // Save gap analysis
  await supabase.from('gap_analyses').insert({
    generated_resume_id: generatedResume.id,
    identified_gaps: gapAnalysis.identified_gaps ?? [],
    reframing_suggestions: gapAnalysis.reframing_suggestions ?? [],
    actionable_advice: gapAnalysis.actionable_advice ?? [],
    clarifying_questions: clarifying_answers
      ? ((gapAnalysis.clarifying_questions as { key: string; question: string }[]) ?? []).map((q) => ({
          ...q,
          answer: clarifying_answers.find((a: { key: string }) => a.key === q.key)?.answer ?? '',
        }))
      : [],
  })

  return NextResponse.json({
    status: 'complete',
    resume: generatedResume,
    gap_analysis: gapAnalysis,
  })
}
