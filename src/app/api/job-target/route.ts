import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getLLMProvider } from '@/lib/llm'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('job_targets')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ targets: data })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { job_title, company_name, job_url, job_description_text } = body

  if (!job_description_text?.trim()) {
    return NextResponse.json({ error: 'job_description_text is required' }, { status: 400 })
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('preferred_llm, user_api_keys')
    .eq('id', user.id)
    .single()

  // Parse job requirements with LLM
  let parsedRequirements: Record<string, unknown> = {}
  try {
    const llm = getLLMProvider(
      profile?.preferred_llm ?? 'claude',
      profile?.user_api_keys as Record<string, string> ?? {}
    )
    const result = await llm.complete({
      messages: [
        {
          role: 'system',
          content: 'You are a job description parser. Extract structured requirements and return valid JSON only.',
        },
        {
          role: 'user',
          content: `Parse this job description and return JSON with this structure:
{
  "required_skills": [],
  "nice_to_have": [],
  "responsibilities": [],
  "keywords": [],
  "experience_level": "",
  "job_type": ""
}

JOB DESCRIPTION:
${job_description_text.slice(0, 5000)}`,
        },
      ],
      temperature: 0.1,
      responseFormat: 'json',
    })
    parsedRequirements = JSON.parse(result.content)
  } catch (e) {
    console.error('Job parsing error:', e)
  }

  const { data: target, error } = await supabase
    .from('job_targets')
    .insert({
      user_id: user.id,
      job_title: job_title ?? '',
      company_name: company_name ?? '',
      job_url: job_url ?? null,
      job_description_text,
      parsed_requirements: parsedRequirements,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ target }, { status: 201 })
}
