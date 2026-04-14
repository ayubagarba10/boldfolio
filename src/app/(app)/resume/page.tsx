import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, ChevronRight } from 'lucide-react'

export default async function ResumeHistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: resumes } = await supabase
    .from('generated_resumes')
    .select('id, llm_used, overall_confidence_score, generated_at, job_targets(job_title, company_name)')
    .eq('user_id', user.id)
    .order('generated_at', { ascending: false })

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Resume History</h1>
          <p className="text-muted-foreground mt-1">All your AI-generated resumes</p>
        </div>
        <Link href="/job-target">
          <Button><Plus className="w-4 h-4 mr-2" />New resume</Button>
        </Link>
      </div>

      {!resumes || resumes.length === 0 ? (
        <div className="text-center py-16 border rounded-xl">
          <p className="font-medium mb-2">No resumes yet</p>
          <p className="text-muted-foreground text-sm mb-6">
            Add a job you want to apply for, then generate your first tailored resume.
          </p>
          <Link href="/job-target">
            <Button>Create your first resume</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {resumes.map((r) => {
            const job = r.job_targets as { job_title?: string; company_name?: string } | null
            return (
              <Link
                key={r.id}
                href={`/resume/${r.id}`}
                className="flex items-center justify-between p-4 border rounded-xl hover:border-primary/30 hover:bg-muted/20 transition-all"
              >
                <div>
                  <div className="font-medium">{job?.job_title ?? 'Untitled Role'}</div>
                  <div className="text-sm text-muted-foreground">
                    {job?.company_name} · {new Date(r.generated_at).toLocaleDateString()} · {r.llm_used}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {r.overall_confidence_score && (
                    <Badge
                      variant={r.overall_confidence_score >= 70 ? 'default' : 'secondary'}
                      className="text-sm"
                    >
                      {Math.round(r.overall_confidence_score)}% match
                    </Badge>
                  )}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
