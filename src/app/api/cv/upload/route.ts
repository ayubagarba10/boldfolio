import { NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getLLMProvider } from '@/lib/llm'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const fileName = file.name
  const fileType = fileName.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx'
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  // Parse raw text from CV
  let rawText = ''
  try {
    if (fileType === 'pdf') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pdfParse = (await import('pdf-parse')) as any
      const result = await (pdfParse.default ?? pdfParse)(buffer)
      rawText = result.text
    } else {
      const mammoth = await import('mammoth')
      const result = await mammoth.extractRawText({ buffer })
      rawText = result.value
    }
  } catch (e) {
    console.error('CV parse error:', e)
    return NextResponse.json({ error: 'Failed to parse file' }, { status: 422 })
  }

  // Use LLM to structure the CV content
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('preferred_llm, user_api_keys')
    .eq('id', user.id)
    .single()

  let parsedContent: Record<string, unknown> = {}
  try {
    const llm = getLLMProvider(
      profile?.preferred_llm ?? 'claude',
      profile?.user_api_keys as Record<string, string> ?? {}
    )
    const result = await llm.complete({
      messages: [
        {
          role: 'system',
          content: 'You are a CV parser. Extract structured information from the CV text and return valid JSON only. No explanation, just JSON.',
        },
        {
          role: 'user',
          content: `Parse this CV and return JSON with this exact structure:
{
  "contact": { "name": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "", "website": "" },
  "summary": "",
  "experience": [{ "title": "", "company": "", "location": "", "start_date": "", "end_date": "", "current": false, "description": "" }],
  "education": [{ "degree": "", "institution": "", "location": "", "graduation_date": "", "gpa": "" }],
  "skills": { "technical": [], "tools": [], "soft": [] },
  "certifications": [{ "name": "", "issuer": "", "date": "" }],
  "projects": [{ "name": "", "description": "", "technologies": [], "url": "" }]
}

CV TEXT:
${rawText.slice(0, 8000)}`,
        },
      ],
      temperature: 0.1,
      responseFormat: 'json',
    })
    parsedContent = JSON.parse(result.content)
  } catch (e) {
    console.error('CV structuring error:', e)
    parsedContent = { raw: rawText.slice(0, 5000) }
  }

  // Upload file to Supabase Storage
  const adminClient = await createAdminClient()
  const storagePath = `${user.id}/${Date.now()}_${fileName}`
  const { error: uploadError } = await adminClient.storage
    .from('cv-uploads')
    .upload(storagePath, buffer, { contentType: file.type, upsert: false })

  if (uploadError) {
    console.error('Storage upload error:', uploadError)
    // Continue without storage — save CV data without file URL
  }

  const { data: cv, error: cvError } = await supabase
    .from('cvs')
    .insert({
      user_id: user.id,
      original_file_url: uploadError ? '' : storagePath,
      file_name: fileName,
      file_type: fileType,
      raw_text: rawText.slice(0, 50000),
      parsed_content: parsedContent,
      is_active: true,
    })
    .select()
    .single()

  if (cvError) {
    return NextResponse.json({ error: cvError.message }, { status: 500 })
  }

  return NextResponse.json({ cv })
}
