import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const format = searchParams.get('format') ?? 'pdf'

  const { data: resume } = await supabase
    .from('generated_resumes')
    .select('*, job_targets(job_title, company_name)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })

  const content = resume.resume_content as Record<string, unknown>
  const jobTarget = resume.job_targets as { job_title: string; company_name: string } | null
  const documentType = (resume as Record<string, unknown>).document_type as string ?? 'resume'
  const documentTitle = (resume as Record<string, unknown>).document_title as string | null

  if (format === 'word') {
    const { Document, Paragraph, TextRun, HeadingLevel, Packer } = await import('docx')

    const fileSlug = documentTitle
      ? documentTitle.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '_').slice(0, 60)
      : `${(content.contact as Record<string, string>)?.name?.replace(/\s+/g, '_') ?? 'document'}_${jobTarget?.company_name?.replace(/\s+/g, '_') ?? 'company'}_${documentType}`

    let doc: InstanceType<typeof Document>

    if (documentType === 'cover_letter') {
      const cl = content as { opening?: string; body_paragraphs?: string[]; closing?: string }
      doc = new Document({
        sections: [{
          children: [
            new Paragraph({ text: documentTitle ?? 'Cover Letter', heading: HeadingLevel.TITLE }),
            new Paragraph({ text: '' }),
            ...(cl.opening ? [new Paragraph({ text: cl.opening }), new Paragraph({ text: '' })] : []),
            ...(cl.body_paragraphs ?? []).flatMap(p => [new Paragraph({ text: p }), new Paragraph({ text: '' })]),
            ...(cl.closing ? [new Paragraph({ text: cl.closing })] : []),
          ],
        }],
      })
    } else if (documentType === 'personal_statement') {
      const ps = content as { hook?: string; narrative?: string; fit?: string; closing?: string }
      const sectionLabels: Record<string, string> = { hook: 'Opening', narrative: 'My Story', fit: 'Why This Role', closing: 'Closing' }
      doc = new Document({
        sections: [{
          children: [
            new Paragraph({ text: documentTitle ?? 'Personal Statement', heading: HeadingLevel.TITLE }),
            new Paragraph({ text: '' }),
            ...((['hook', 'narrative', 'fit', 'closing'] as const).flatMap(key => {
              const text = ps[key]
              if (!text) return []
              return [
                new Paragraph({ text: sectionLabels[key], heading: HeadingLevel.HEADING_1 }),
                new Paragraph({ text }),
                new Paragraph({ text: '' }),
              ]
            })),
          ],
        }],
      })
    } else {
      // Resume
      const contact = content.contact as Record<string, string> | null
      const experience = content.experience as Record<string, unknown>[] | null
      const skills = content.skills as Record<string, string[]> | null
      const projects = content.projects as Record<string, unknown>[] | null
      const education = content.education as { degree?: string; institution?: string; graduation_date?: string }[] | null
      const targetPosition = content.target_position as string | null

      doc = new Document({
        sections: [{
          children: [
            new Paragraph({ text: contact?.name ?? 'Resume', heading: HeadingLevel.TITLE }),
            ...(targetPosition ? [new Paragraph({ children: [new TextRun({ text: targetPosition, bold: true, size: 24 })] })] : []),
            new Paragraph({ children: [new TextRun({ text: [contact?.email, contact?.phone, contact?.location].filter(Boolean).join(' | '), size: 20 })] }),
            ...(contact?.linkedin ? [new Paragraph({ children: [new TextRun({ text: contact.linkedin, size: 20 })] })] : []),
            new Paragraph({ text: '' }),
            new Paragraph({ text: 'SUMMARY', heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: content.summary as string ?? '' }),
            new Paragraph({ text: '' }),
            ...(experience && experience.length > 0 ? [
              new Paragraph({ text: 'EXPERIENCE', heading: HeadingLevel.HEADING_1 }),
              ...experience.flatMap(exp => [
                new Paragraph({ children: [new TextRun({ text: `${exp.title} — ${exp.company}`, bold: true })] }),
                new Paragraph({ children: [new TextRun({ text: `${exp.start_date}–${exp.current ? 'Present' : exp.end_date}`, italics: true, size: 20 })] }),
                ...(exp.bullets as string[] ?? []).map(b => new Paragraph({ text: `• ${b}` })),
                new Paragraph({ text: '' }),
              ])
            ] : []),
            ...(projects && projects.length > 0 ? [
              new Paragraph({ text: 'PROJECTS', heading: HeadingLevel.HEADING_1 }),
              ...projects.flatMap(proj => [
                new Paragraph({ children: [new TextRun({ text: proj.name as string, bold: true })] }),
                new Paragraph({ text: proj.description as string ?? '' }),
                ...(proj.url ? [new Paragraph({ children: [new TextRun({ text: proj.url as string, size: 20 })] })] : []),
                new Paragraph({ text: '' }),
              ])
            ] : []),
            ...(skills ? [
              new Paragraph({ text: 'SKILLS', heading: HeadingLevel.HEADING_1 }),
              ...(skills.technical?.length ? [new Paragraph({ text: `Technical: ${skills.technical.join(', ')}` })] : []),
              ...(skills.tools?.length ? [new Paragraph({ text: `Tools: ${skills.tools.join(', ')}` })] : []),
              new Paragraph({ text: '' }),
            ] : []),
            ...(education && education.length > 0 ? [
              new Paragraph({ text: 'EDUCATION', heading: HeadingLevel.HEADING_1 }),
              ...education.flatMap(edu => [
                new Paragraph({ children: [new TextRun({ text: edu.degree ?? '', bold: true })] }),
                new Paragraph({ children: [new TextRun({ text: `${edu.institution ?? ''}${edu.graduation_date ? ` · ${edu.graduation_date}` : ''}`, italics: true, size: 20 })] }),
                new Paragraph({ text: '' }),
              ])
            ] : []),
          ],
        }],
      })
    }

    const buffer = await Packer.toBuffer(doc)
    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileSlug}.docx"`,
      },
    })
  }

  // PDF: Return the resume data as JSON for client-side PDF generation
  // The client will use @react-pdf/renderer to generate the actual PDF
  return NextResponse.json({ resume_content: content, job_title: jobTarget?.job_title, company: jobTarget?.company_name })
}
