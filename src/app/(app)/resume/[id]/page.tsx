'use client'

import { useEffect, useState, use, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { toast } from 'sonner'
import { Download, Info, AlertTriangle, CheckCircle2, MessageSquare, Loader2, RefreshCw, XCircle, AlertCircle, Sparkles, Pencil, Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import Link from 'next/link'

type GenerationState = 'loading_prereqs' | 'checklist' | 'generating' | 'needs_clarification' | 'complete' | 'error'

interface ClarifyingQuestion { key: string; question: string }
interface HonestyFlag { claim: string; section: string; flag: 'legitimate' | 'stretch' | 'fabrication'; note: string }
interface ResumeContent {
  contact?: Record<string, string>
  target_position?: string
  summary?: string
  experience?: { title: string; company: string; start_date: string; end_date: string; current: boolean; bullets: string[] }[]
  projects?: { name: string; description: string; technologies: string[]; url?: string }[]
  skills?: { technical: string[]; tools: string[] }
  education?: { degree: string; institution: string; graduation_date: string }[]
}
interface PrereqCheck {
  ready: boolean
  message: string | null
  data?: Record<string, string> | null
}
interface Prerequisites {
  cv: PrereqCheck
  job: PrereqCheck
  profile: PrereqCheck
  llm: PrereqCheck & { provider?: string }
  all_ready: boolean
}

const FLAG_CONFIG = {
  legitimate: { icon: CheckCircle2, color: 'text-green-600', label: 'Verified' },
  stretch: { icon: AlertTriangle, color: 'text-yellow-600', label: 'Stretch' },
  fabrication: { icon: AlertTriangle, color: 'text-red-600', label: 'Fabrication risk' },
}

export default function ResumeGenerationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-6 text-muted-foreground">Loading...</div>}>
      <ResumeGenerationContent params={params} />
    </Suspense>
  )
}

function ResumeGenerationContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const searchParams = useSearchParams()
  const router = useRouter()
  const jobId = searchParams.get('job')
  const isNew = id === 'new'

  const [state, setState] = useState<GenerationState>(isNew ? 'loading_prereqs' : 'generating')
  const [prerequisites, setPrerequisites] = useState<Prerequisites | null>(null)
  const [clarifyingQuestions, setClarifyingQuestions] = useState<ClarifyingQuestion[]>([])
  const [clarifyingAnswers, setClarifyingAnswers] = useState<Record<string, string>>({})
  const [gapAnalysis, setGapAnalysis] = useState<Record<string, unknown> | null>(null)
  const [resume, setResume] = useState<Record<string, unknown> | null>(null)
  const [honestyFlags, setHonestyFlags] = useState<HonestyFlag[]>([])
  const [sectionScores, setSectionScores] = useState<Record<string, number>>({})
  const [explanations, setExplanations] = useState<Record<string, string>>({})
  const [resumeContent, setResumeContent] = useState<ResumeContent | null>(null)
  const [overallScore, setOverallScore] = useState<number | null>(null)
  const [cvId, setCvId] = useState<string | null>(null)
  const [jobTargetId, setJobTargetId] = useState<string | null>(null)
  const [llmPreference] = useState<string>('claude')
  const [pageLengthMode, setPageLengthMode] = useState<'ONE_PAGE' | 'TWO_PAGE' | 'AUTO'>('AUTO')
  const [documentType, setDocumentType] = useState<'resume' | 'cover_letter' | 'personal_statement'>('resume')
  const [documentTitle, setDocumentTitle] = useState<string>('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>('')

  useEffect(() => {
    if (!isNew && id) {
      loadExistingResume(id)
    } else if (isNew && jobId) {
      loadPrerequisites()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew, jobId])

  async function loadPrerequisites() {
    setState('loading_prereqs')
    try {
      const res = await fetch(`/api/resume/validate?job_target_id=${jobId}`)
      const data: Prerequisites = await res.json()
      setPrerequisites(data)
      // Also grab the cv id for later use
      if (data.cv?.data?.id) {
        setCvId(data.cv.data.id)
      }
      setState('checklist')
    } catch {
      // If validation fails, proceed anyway and let generation surface the real error
      setState('checklist')
    }
  }

  async function loadExistingResume(resumeId: string) {
    setState('generating')
    const res = await fetch(`/api/resume/${resumeId}`)
    if (!res.ok) { setState('error'); setErrorMessage('Could not load this resume.'); return }
    const data = await res.json()
    applyResumeData(data)
    setState('complete')
  }

  function applyResumeData(data: Record<string, unknown>) {
    const r = (data.resume ?? data) as Record<string, unknown>
    setResume(r)
    setResumeContent(r.resume_content as ResumeContent)
    setHonestyFlags((r.honesty_check_flags as HonestyFlag[]) ?? [])
    setSectionScores((r.section_confidence_scores as Record<string, number>) ?? {})
    setExplanations((r.explanation_of_choices as Record<string, string>) ?? {})
    setOverallScore(r.overall_confidence_score as number ?? null)
    if (r.page_length_mode) setPageLengthMode(r.page_length_mode as 'ONE_PAGE' | 'TWO_PAGE' | 'AUTO')
    if (r.document_type) setDocumentType(r.document_type as 'resume' | 'cover_letter' | 'personal_statement')
    if (r.document_title) setDocumentTitle(r.document_title as string)
    if (r.job_target_id) setJobTargetId(r.job_target_id as string)
    if (r.cv_id) setCvId(r.cv_id as string)
    if (data.gap_analysis) setGapAnalysis(data.gap_analysis as Record<string, unknown>)
  }

  async function startGeneration(answers?: Record<string, string>) {
    const effectiveJobId = jobId ?? jobTargetId
    if (!effectiveJobId) return
    setState('generating')

    try {
      const res = await fetch('/api/resume/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cv_id: cvId,
          job_target_id: effectiveJobId,
          clarifying_answers: answers
            ? Object.entries(answers).map(([key, answer]) => ({
                key,
                question: clarifyingQuestions.find(q => q.key === key)?.question ?? key,
                answer,
              }))
            : undefined,
          llm_preference: llmPreference,
          page_length_mode: pageLengthMode,
          document_type: documentType,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Generation failed')

      if (data.status === 'needs_clarification') {
        setClarifyingQuestions(data.clarifying_questions ?? [])
        setGapAnalysis(data.gap_analysis)
        setState('needs_clarification')
      } else {
        applyResumeData(data)
        setState('complete')
        if (isNew) {
          router.replace(`/resume/${(data.resume as Record<string, unknown>).id}`)
        }
      }
    } catch (e) {
      const msg = (e as Error).message ?? 'Generation failed. Please try again.'
      setErrorMessage(msg)
      toast.error(msg)
      setState('error')
    }
  }

  function handleAnswerChange(key: string, value: string) {
    setClarifyingAnswers(prev => ({ ...prev, [key]: value }))
  }

  function submitAnswers() {
    const allAnswered = clarifyingQuestions.every(q => clarifyingAnswers[q.key]?.trim())
    if (!allAnswered) { toast.error('Please answer all questions'); return }
    startGeneration(clarifyingAnswers)
  }

  async function saveTitle() {
    if (!resume?.id) return
    setEditingTitle(false)
    await fetch(`/api/resume/${resume.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document_title: documentTitle }),
    })
  }

  async function handleDownloadWord() {
    if (!resume) return
    const res = await fetch(`/api/resume/${resume.id}/download?format=word`)
    if (!res.ok) { toast.error('Download failed'); return }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const disposition = res.headers.get('Content-Disposition') ?? ''
    const match = disposition.match(/filename="([^"]+)"/)
    a.download = match ? match[1] : 'document.docx'
    a.click()
    URL.revokeObjectURL(url)
  }

  // Loading prerequisites
  if (state === 'loading_prereqs') {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
        <p className="text-muted-foreground">Checking prerequisites...</p>
      </div>
    )
  }

  // Pre-generation checklist
  if (state === 'checklist') {
    const checks = prerequisites ? [
      { label: 'CV uploaded and parsed', ready: prerequisites.cv.ready, message: prerequisites.cv.message, href: '/cv' },
      { label: 'Job target added', ready: prerequisites.job.ready, message: prerequisites.job.message, href: '/job-target' },
      { label: 'Profile complete', ready: prerequisites.profile.ready, message: prerequisites.profile.message, href: '/profile' },
      { label: 'AI service available', ready: prerequisites.llm.ready, message: prerequisites.llm.message, href: '/settings' },
    ] : []

    const allReady = prerequisites?.all_ready ?? true

    return (
      <div className="p-6 max-w-xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">Ready to generate your resume?</h1>
          <p className="text-muted-foreground text-sm">
            All checks must pass before generation can begin.
          </p>
        </div>

        {checks.length > 0 && (
          <div className="border rounded-xl p-4 mb-6 space-y-3">
            {checks.map((check, i) => (
              <div key={i} className="flex items-start gap-3">
                {check.ready
                  ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                  : <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                }
                <div className="flex-1 min-w-0">
                  <span className={`text-sm font-medium ${check.ready ? '' : 'text-red-600'}`}>{check.label}</span>
                  {!check.ready && check.message && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {check.message}{' '}
                      <Link href={check.href} className="underline text-primary">Fix this</Link>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Document type selector */}
        <div className="border rounded-xl p-4 mb-4 bg-muted/20">
          <p className="font-medium text-sm mb-3">What would you like to generate?</p>
          <div className="flex gap-2 flex-wrap">
            {([
              { value: 'resume', label: 'Resume' },
              { value: 'cover_letter', label: 'Cover Letter' },
              { value: 'personal_statement', label: 'Personal Statement' },
            ] as const).map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setDocumentType(value)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                  documentType === value
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border hover:bg-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Page length mode selector (resume only) */}
        {documentType === 'resume' && <div className="border rounded-xl p-4 mb-4 bg-muted/20">
          <p className="font-medium text-sm mb-1">Resume length</p>
          <p className="text-xs text-muted-foreground mb-3">
            Auto is recommended — the AI picks 1 page for early-career, 2 pages for more experience.
          </p>
          <div className="flex gap-2 flex-wrap">
            {([
              { value: 'AUTO', label: 'Auto (recommended)' },
              { value: 'ONE_PAGE', label: '1 Page' },
              { value: 'TWO_PAGE', label: '2 Pages' },
            ] as const).map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setPageLengthMode(value)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                  pageLengthMode === value
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border hover:bg-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>}

        <Button
          size="lg"
          onClick={() => startGeneration()}
          disabled={!allReady}
          className="w-full gap-2"
        >
          <Sparkles className="w-4 h-4" />
          {documentType === 'cover_letter' ? 'Generate cover letter' : documentType === 'personal_statement' ? 'Generate personal statement' : 'Generate my tailored resume'}
        </Button>

        {!allReady && (
          <p className="text-xs text-muted-foreground text-center mt-3">
            Fix the issues above before generating.
          </p>
        )}
      </div>
    )
  }

  // Generating
  if (state === 'generating') {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <h2 className="text-xl font-semibold mb-2">
          {documentType === 'cover_letter' ? 'Writing your cover letter...' : documentType === 'personal_statement' ? 'Writing your personal statement...' : 'Building your resume...'}
        </h2>
        <p className="text-muted-foreground text-center max-w-sm text-sm">
          Running gap analysis, generating your tailored document, and checking for honesty. This takes about 20–40 seconds.
        </p>
      </div>
    )
  }

  // Error state
  if (state === 'error') {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] max-w-md mx-auto text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mb-4" />
        <h2 className="text-lg font-semibold mb-2">Generation failed</h2>
        {errorMessage && (
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{errorMessage}</p>
        )}
        <div className="flex flex-col gap-2 w-full">
          <Button onClick={() => startGeneration()} className="gap-2">
            <RefreshCw className="w-4 h-4" />Try again
          </Button>
          <div className="flex gap-2">
            <Link href="/cv" className="flex-1">
              <Button variant="outline" className="w-full text-xs">Check CV</Button>
            </Link>
            <Link href="/job-target" className="flex-1">
              <Button variant="outline" className="w-full text-xs">Check job target</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (state === 'needs_clarification') {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">A few quick questions</h1>
          <p className="text-muted-foreground">
            The AI identified some gaps. These answers will help build a stronger, more accurate resume.
          </p>
        </div>

        {/* Gap analysis summary */}
        {gapAnalysis?.identified_gaps != null && Array.isArray(gapAnalysis.identified_gaps) && (
          <div className="mb-6 p-4 border rounded-xl bg-muted/20">
            <p className="font-medium text-sm mb-3">Gap Analysis</p>
            <div className="space-y-2">
              {(gapAnalysis.identified_gaps as { area: string; severity: string; detail: string }[]).slice(0, 4).map((gap, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <Badge
                    variant={gap.severity === 'critical' ? 'destructive' : gap.severity === 'moderate' ? 'secondary' : 'outline'}
                    className="text-xs shrink-0 mt-0.5"
                  >
                    {gap.severity}
                  </Badge>
                  <span className="text-muted-foreground">{gap.area}: {gap.detail}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-6">
          {clarifyingQuestions.map((q) => (
            <div key={q.key}>
              <label className="text-sm font-medium mb-2 block">{q.question}</label>
              <Textarea
                placeholder="Be specific — even a sentence or two helps..."
                value={clarifyingAnswers[q.key] ?? ''}
                onChange={e => handleAnswerChange(q.key, e.target.value)}
                rows={3}
              />
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <Button onClick={submitAnswers} size="lg">
            Generate my resume
          </Button>
          <Button variant="outline" onClick={() => startGeneration({})}>
            Skip questions
          </Button>
        </div>
      </div>
    )
  }

  // Complete state — show the resume
  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex-1 min-w-0 mr-4">
          {editingTitle ? (
            <div className="flex items-center gap-2">
              <Input
                value={documentTitle}
                onChange={e => setDocumentTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveTitle()}
                className="text-base font-bold h-8 max-w-sm"
                autoFocus
              />
              <button onClick={saveTitle} className="text-primary hover:text-primary/80">
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              className="flex items-center gap-2 group text-left"
              onClick={() => setEditingTitle(true)}
            >
              <h1 className="text-xl font-bold truncate">
                {documentTitle || 'Your Tailored Document'}
              </h1>
              <Pencil className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </button>
          )}
          {overallScore !== null && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-muted-foreground">Overall match:</span>
              <Badge variant={overallScore >= 70 ? 'default' : 'secondary'}>
                {Math.round(overallScore)}%
              </Badge>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/mentor?resume=${resume?.id}`}>
            <Button variant="outline" size="sm" className="gap-1">
              <MessageSquare className="w-4 h-4" />Mentor
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={handleDownloadWord} className="gap-1">
            <Download className="w-4 h-4" />Word
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Resume content */}
        <div className="lg:col-span-2 border rounded-xl p-6 space-y-6 bg-background">
          {resumeContent?.contact && (
            <div className="border-b pb-4">
              <h2 className="text-2xl font-bold">{resumeContent.contact.name}</h2>
              {resumeContent.target_position && (
                <p className="text-base font-medium text-primary mt-0.5">{resumeContent.target_position}</p>
              )}
              <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-2">
                {[resumeContent.contact.email, resumeContent.contact.phone, resumeContent.contact.location]
                  .filter(Boolean).map((v, i) => <span key={i}>{v}</span>)}
              </div>
              {(resumeContent.contact.linkedin || resumeContent.contact.github) && (
                <div className="text-sm mt-1 flex gap-3">
                  {resumeContent.contact.linkedin && <span className="text-primary">{resumeContent.contact.linkedin}</span>}
                  {resumeContent.contact.github && <span className="text-primary">{resumeContent.contact.github}</span>}
                </div>
              )}
            </div>
          )}

          {resumeContent?.summary && (
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-2">Summary</h3>
              <p className="text-sm leading-relaxed">{resumeContent.summary}</p>
              <SectionScore score={sectionScores.summary} explanation={explanations.summary} />
            </div>
          )}

          {resumeContent?.experience && resumeContent.experience.length > 0 && (
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-3">Experience</h3>
              <div className="space-y-4">
                {resumeContent.experience.map((exp, i) => (
                  <div key={i}>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-semibold">{exp.title}</div>
                        <div className="text-sm text-muted-foreground">{exp.company}</div>
                      </div>
                      <div className="text-sm text-muted-foreground shrink-0">
                        {exp.start_date}–{exp.current ? 'Present' : exp.end_date}
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {exp.bullets?.map((bullet, j) => (
                        <li key={j} className="text-sm flex items-start gap-2">
                          <span className="shrink-0 mt-1.5 w-1 h-1 rounded-full bg-foreground" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <SectionScore score={sectionScores.experience} explanation={explanations.experience} />
            </div>
          )}

          {resumeContent?.projects && resumeContent.projects.length > 0 && (
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-3">Projects</h3>
              <div className="space-y-3">
                {resumeContent.projects.map((proj, i) => (
                  <div key={i}>
                    <div className="flex items-start justify-between">
                      <span className="font-semibold text-sm">{proj.name}</span>
                      {proj.url && <a href={proj.url} className="text-xs text-primary hover:underline" target="_blank" rel="noopener noreferrer">Link</a>}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{proj.description}</p>
                    {proj.technologies && proj.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {proj.technologies.map((t, j) => (
                          <Badge key={j} variant="outline" className="text-xs">{t}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <SectionScore score={sectionScores.projects} explanation={explanations.projects} />
            </div>
          )}

          {resumeContent?.skills && (
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-2">Skills</h3>
              {resumeContent.skills.technical?.length > 0 && (
                <p className="text-sm"><span className="font-medium">Technical: </span>{resumeContent.skills.technical.join(', ')}</p>
              )}
              {resumeContent.skills.tools?.length > 0 && (
                <p className="text-sm mt-1"><span className="font-medium">Tools: </span>{resumeContent.skills.tools.join(', ')}</p>
              )}
              <SectionScore score={sectionScores.skills} explanation={explanations.skills} />
            </div>
          )}

          {resumeContent?.education && resumeContent.education.length > 0 && (
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-2">Education</h3>
              {resumeContent.education.map((edu, i) => (
                <div key={i} className="text-sm">
                  <div className="font-semibold">{edu.degree}</div>
                  <div className="text-muted-foreground">{edu.institution} · {edu.graduation_date}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cover letter renderer */}
        {documentType === 'cover_letter' && (
          <div className="lg:col-span-2 border rounded-xl p-6 space-y-4 bg-background">
            <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground">Cover Letter</h3>
            {(resumeContent as unknown as { opening?: string; body_paragraphs?: string[]; closing?: string })?.opening && (
              <p className="text-sm leading-relaxed">{(resumeContent as unknown as { opening: string }).opening}</p>
            )}
            {(resumeContent as unknown as { body_paragraphs?: string[] })?.body_paragraphs?.map((para, i) => (
              <p key={i} className="text-sm leading-relaxed">{para}</p>
            ))}
            {(resumeContent as unknown as { closing?: string })?.closing && (
              <p className="text-sm leading-relaxed">{(resumeContent as unknown as { closing: string }).closing}</p>
            )}
          </div>
        )}

        {/* Personal statement renderer */}
        {documentType === 'personal_statement' && (
          <div className="lg:col-span-2 border rounded-xl p-6 space-y-4 bg-background">
            {(['hook', 'narrative', 'fit', 'closing'] as const).map(section => {
              const text = (resumeContent as unknown as Record<string, string>)?.[section]
              if (!text) return null
              const labels: Record<string, string> = { hook: 'Opening', narrative: 'My Story', fit: 'Why This Role', closing: 'Closing' }
              return (
                <div key={section}>
                  <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground mb-2">{labels[section]}</h3>
                  <p className="text-sm leading-relaxed">{text}</p>
                </div>
              )
            })}
          </div>
        )}

        {/* Sidebar: honesty checks + scores */}
        <div className="space-y-4">
          {/* Section confidence scores */}
          <div className="border rounded-xl p-4">
            <h3 className="font-semibold text-sm mb-3">Match Scores</h3>
            {Object.entries(sectionScores).map(([section, score]) => (
              <div key={section} className="mb-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="capitalize">{section}</span>
                  <span className="font-medium">{Math.round(score)}%</span>
                </div>
                <Progress value={score} className="h-1.5" />
              </div>
            ))}
          </div>

          {/* Honesty check */}
          {honestyFlags.length > 0 && (
            <div className="border rounded-xl p-4">
              <h3 className="font-semibold text-sm mb-3">Honesty Check</h3>
              <div className="space-y-2">
                {honestyFlags.slice(0, 5).map((flag, i) => {
                  const config = FLAG_CONFIG[flag.flag]
                  return (
                    <div key={i} className="text-xs">
                      <div className={`flex items-center gap-1.5 font-medium ${config.color}`}>
                        <config.icon className="w-3.5 h-3.5" />
                        {config.label}
                      </div>
                      <p className="text-muted-foreground mt-0.5 line-clamp-2">{flag.note}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Gap analysis */}
          {gapAnalysis && (
            <div className="border rounded-xl p-4">
              <h3 className="font-semibold text-sm mb-3">Gap Analysis</h3>
              {(gapAnalysis.identified_gaps as { area: string; severity: string; reframe_suggestion?: string }[] ?? []).slice(0, 4).map((gap, i) => (
                <div key={i} className="mb-2 text-xs">
                  <Badge
                    variant={gap.severity === 'critical' ? 'destructive' : 'secondary'}
                    className="text-xs mb-1"
                  >{gap.area}</Badge>
                  {gap.reframe_suggestion && (
                    <p className="text-muted-foreground">{gap.reframe_suggestion}</p>
                  )}
                </div>
              ))}
              <Link href={`/mentor?resume=${resume?.id}&topic=gap_analysis`}>
                <Button size="sm" variant="outline" className="w-full mt-2 text-xs">
                  Discuss with mentor
                </Button>
              </Link>
            </div>
          )}

          {/* Page length + Regenerate */}
          <div className="border rounded-xl p-4 bg-muted/20">
            <p className="font-medium text-sm mb-1">Resume length</p>
            <p className="text-xs text-muted-foreground mb-3">Change and regenerate to get a different format.</p>
            <div className="flex gap-2 flex-wrap mb-3">
              {([
                { value: 'AUTO', label: 'Auto' },
                { value: 'ONE_PAGE', label: '1 Page' },
                { value: 'TWO_PAGE', label: '2 Pages' },
              ] as const).map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setPageLengthMode(value)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    pageLengthMode === value
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <Button variant="outline" className="w-full" onClick={() => startGeneration()}>
              <RefreshCw className="w-4 h-4 mr-2" />Regenerate
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionScore({ score, explanation }: { score?: number; explanation?: string }) {
  if (!score && !explanation) return null
  return (
    <div className="mt-2 flex items-center gap-2">
      {score !== undefined && (
        <Badge variant="outline" className="text-xs">
          {Math.round(score)}% match
        </Badge>
      )}
      {explanation && (
        <Sheet>
          <SheetTrigger className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1">
            <Info className="w-3 h-3" />Why?
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>AI Explanation</SheetTitle>
            </SheetHeader>
            <p className="text-sm mt-4 text-muted-foreground leading-relaxed">{explanation}</p>
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
