import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const jobTargetId = searchParams.get('job_target_id')

  const [
    { data: profile },
    { data: cv },
    { data: jobTarget },
  ] = await Promise.all([
    supabase.from('user_profiles').select('name, career_objective, preferred_llm, user_api_keys').eq('id', user.id).single(),
    supabase.from('cvs').select('id, file_name, parsed_content').eq('user_id', user.id).eq('is_active', true).order('uploaded_at', { ascending: false }).limit(1).maybeSingle(),
    jobTargetId
      ? supabase.from('job_targets').select('id, job_title, job_description_text, parsed_requirements').eq('id', jobTargetId).eq('user_id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const cvReady = !!(cv?.id && cv?.parsed_content)
  const cvMessage = !cv ? 'No CV uploaded — go to the CV page to upload one.' : !cv.parsed_content ? 'CV uploaded but could not be parsed — try re-uploading.' : null

  const jobReady = !!(jobTarget?.id && jobTarget?.job_description_text?.trim())
  const jobMessage = !jobTarget ? 'No job target selected.' : !jobTarget.job_description_text?.trim() ? 'Job target has no description — re-add the job.' : null

  const profileReady = !!(profile?.name?.trim())
  const profileMessage = !profileReady ? 'Profile incomplete — add your name in Profile settings.' : null

  // LLM check: just verify a key is configured (no API call needed)
  const apiKeys = profile?.user_api_keys as Record<string, string> | null ?? {}
  const preferredLlm = profile?.preferred_llm ?? 'claude'
  const llmKeyMap: Record<string, string> = {
    claude: process.env.ANTHROPIC_API_KEY ?? apiKeys.anthropic ?? '',
    gpt4: process.env.OPENAI_API_KEY ?? apiKeys.openai ?? '',
    gemini: process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? apiKeys.gemini ?? '',
    perplexity: process.env.PERPLEXITY_API_KEY ?? apiKeys.perplexity ?? '',
  }
  const llmReady = !!(llmKeyMap[preferredLlm] || llmKeyMap.claude)
  const llmMessage = !llmReady ? 'No AI API key configured — add one in Settings.' : null

  return NextResponse.json({
    cv: { ready: cvReady, message: cvMessage, data: cv ? { id: cv.id, file_name: cv.file_name } : null },
    job: { ready: jobReady, message: jobMessage, data: jobTarget ? { id: jobTarget.id, title: jobTarget.job_title } : null },
    profile: { ready: profileReady, message: profileMessage },
    llm: { ready: llmReady, message: llmMessage, provider: preferredLlm },
    all_ready: cvReady && jobReady && profileReady && llmReady,
  })
}
