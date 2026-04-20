import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { calculateProfileCompleteness, getCompletenessLabel } from '@/lib/profile-completeness'
import { Upload, Plus, FileText, MessageSquare, Briefcase, ChevronRight } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [
    { data: profile },
    { data: cvs },
    { data: kbItems },
    { data: recentResumes },
    { data: jobTargets },
    { data: lastMentor },
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', user.id).single(),
    supabase.from('cvs').select('id').eq('user_id', user.id).eq('is_active', true),
    supabase.from('knowledge_base_items').select('id', { count: 'exact' }).eq('user_id', user.id),
    supabase.from('generated_resumes')
      .select('id, job_target_id, llm_used, overall_confidence_score, generated_at, document_type, document_title, job_targets(job_title, company_name)')
      .eq('user_id', user.id)
      .order('generated_at', { ascending: false })
      .limit(3),
    supabase.from('job_targets').select('id, job_title, company_name').eq('user_id', user.id).order('created_at', { ascending: false }).limit(3),
    supabase.from('mentor_conversations').select('id, topic, title, updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(1),
  ])

  const completeness = profile ? calculateProfileCompleteness({
    profile,
    hasCv: (cvs?.length ?? 0) > 0,
    kbItemCount: kbItems?.length ?? 0,
  }) : 0

  const topicLabels: Record<string, string> = {
    weakness_reframing: 'Weakness Reframing',
    gap_analysis: 'Gap Analysis',
    confidence_coaching: 'Confidence',
    interview_prep: 'Interview Prep',
    general_advice: 'General Advice',
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Good to see you{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}.</h1>
        <p className="text-muted-foreground mt-1">Here&apos;s where things stand.</p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <Link href="/cv">
          <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
            <Upload className="w-5 h-5" />
            <span className="text-sm">Upload CV</span>
          </Button>
        </Link>
        <Link href="/knowledge-base">
          <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
            <Plus className="w-5 h-5" />
            <span className="text-sm">Add Project</span>
          </Button>
        </Link>
        <Link href="/job-target">
          <Button className="w-full h-auto py-4 flex flex-col gap-2">
            <FileText className="w-5 h-5" />
            <span className="text-sm">New Resume</span>
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile completeness */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Profile Completeness</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-3xl font-bold">{completeness}%</span>
              <Badge variant={completeness >= 70 ? 'default' : 'secondary'}>
                {getCompletenessLabel(completeness)}
              </Badge>
            </div>
            <Progress value={completeness} className="h-2 mb-4" />
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Onboarding</span>
                <span>{profile?.onboarding_completed ? '✓' : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>CV uploaded</span>
                <span>{(cvs?.length ?? 0) > 0 ? '✓' : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Knowledge base ({kbItems?.length ?? 0} items)</span>
                <span>{(kbItems?.length ?? 0) >= 3 ? '✓' : `${kbItems?.length ?? 0}/3`}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent resumes */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Resumes</CardTitle>
            <Link href="/resume" className="text-sm text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {recentResumes && recentResumes.length > 0 ? (
              <div className="space-y-3">
                {recentResumes.map((r: Record<string, unknown>) => {
                  const job = r.job_targets as { job_title?: string; company_name?: string } | null
                  return (
                    <Link
                      key={r.id as string}
                      href={`/resume/${r.id}`}
                      className="flex items-center justify-between py-2 border-b last:border-0 hover:text-primary transition-colors"
                    >
                      <div>
                        <div className="font-medium text-sm">
                          {(r.document_title as string | null) ?? job?.job_title ?? 'Untitled'}
                        </div>
                        <div className="text-xs text-muted-foreground">{job?.company_name}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!!r.overall_confidence_score && (
                          <Badge variant="outline" className="text-xs">
                            {Math.round(r.overall_confidence_score as number)}%
                          </Badge>
                        )}
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">
                No resumes yet.{' '}
                <Link href="/job-target" className="text-primary hover:underline">Create your first one.</Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active job targets */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">Job Targets</CardTitle>
            <Link href="/job-target" className="text-sm text-primary hover:underline">
              <Briefcase className="w-4 h-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {jobTargets && jobTargets.length > 0 ? (
              <div className="space-y-2">
                {jobTargets.map((j) => (
                  <div key={j.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <div className="font-medium text-sm">{j.job_title || 'Untitled role'}</div>
                      <div className="text-xs text-muted-foreground">{j.company_name}</div>
                    </div>
                    <Link href={`/resume?job=${j.id}`}>
                      <Button size="sm" variant="outline" className="text-xs h-7">Build resume</Button>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">
                <Link href="/job-target" className="text-primary hover:underline">Add a job you want to apply for.</Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mentor summary */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base">AI Mentor</CardTitle>
            <Link href="/mentor" className="text-sm text-primary hover:underline flex items-center gap-1">
              <MessageSquare className="w-4 h-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {lastMentor && lastMentor.length > 0 ? (
              <div>
                <div className="text-sm mb-1 font-medium">{lastMentor[0].title ?? 'Coaching session'}</div>
                <Badge variant="secondary" className="text-xs mb-3">
                  {topicLabels[lastMentor[0].topic] ?? lastMentor[0].topic}
                </Badge>
                <Link href={`/mentor/${lastMentor[0].id}`}>
                  <Button size="sm" variant="outline" className="w-full">Continue conversation</Button>
                </Link>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">
                <Link href="/mentor" className="text-primary hover:underline">
                  Start a coaching session with your AI mentor.
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
