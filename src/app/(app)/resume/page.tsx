'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus, ChevronRight, Trash2, Loader2, Scroll } from 'lucide-react'

interface ResumeRow {
  id: string
  llm_used: string
  overall_confidence_score: number | null
  generated_at: string
  document_type: string | null
  document_title: string | null
  job_targets: { job_title?: string; company_name?: string } | null
}

const DOC_TYPE_BADGE: Record<string, { label: string; className: string }> = {
  resume: { label: 'Resume', className: 'bg-blue-100 text-blue-800' },
  cover_letter: { label: 'Cover Letter', className: 'bg-amber-100 text-amber-800' },
  personal_statement: { label: 'Personal Statement', className: 'bg-green-100 text-green-800' },
}

export default function ResumeHistoryPage() {
  const router = useRouter()
  const [resumes, setResumes] = useState<ResumeRow[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState<ResumeRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadResumes()
  }, [])

  async function loadResumes() {
    setLoading(true)
    try {
      const res = await fetch('/api/resume')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResumes(data.resumes ?? [])
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/resume/${deleteTarget.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResumes(prev => prev.filter(r => r.id !== deleteTarget.id))
      toast.success('Resume deleted')
      setDeleteTarget(null)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Resume History</h1>
          <p className="text-muted-foreground mt-1">All your AI-generated resumes</p>
        </div>
        <Link href="/job-target">
          <Button><Plus className="w-4 h-4 mr-2" />New resume</Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading resumes…
        </div>
      ) : resumes.length === 0 ? (
        <div className="text-center py-16 border rounded-xl">
          <Scroll className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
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
            const job = r.job_targets
            return (
              <div
                key={r.id}
                className="flex items-center gap-3 p-4 border rounded-xl hover:border-primary/30 hover:bg-muted/20 transition-all"
              >
                {/* Clickable resume info */}
                <button
                  className="flex-1 min-w-0 text-left"
                  onClick={() => router.push(`/resume/${r.id}`)}
                >
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span className="font-medium truncate">
                      {r.document_title ?? `${job?.job_title ?? 'Untitled Role'}${job?.company_name ? ` – ${job.company_name}` : ''}`}
                    </span>
                    {r.document_type && DOC_TYPE_BADGE[r.document_type] && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium shrink-0 ${DOC_TYPE_BADGE[r.document_type].className}`}>
                        {DOC_TYPE_BADGE[r.document_type].label}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground truncate">
                    {job?.company_name} · {new Date(r.generated_at).toLocaleDateString()} · {r.llm_used}
                  </div>
                </button>

                {/* Right side: badge + actions */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  {r.overall_confidence_score != null && (
                    <Badge
                      variant={r.overall_confidence_score >= 70 ? 'default' : 'secondary'}
                      className="text-sm"
                    >
                      {Math.round(r.overall_confidence_score)}% match
                    </Badge>
                  )}
                  <button
                    onClick={() => setDeleteTarget(r)}
                    className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete resume"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => router.push(`/resume/${r.id}`)}
                    className="p-1.5 rounded text-muted-foreground"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete this resume?</DialogTitle>
            <DialogDescription>
              This will permanently delete the resume for{' '}
              <strong>{deleteTarget?.job_targets?.job_title ?? 'this role'}</strong>
              {deleteTarget?.job_targets?.company_name ? ` at ${deleteTarget.job_targets.company_name}` : ''}.
              The gap analysis will also be deleted. Any linked coaching sessions will keep their history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />} disabled={deleting}>
              Cancel
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting…</> : 'Delete resume'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
