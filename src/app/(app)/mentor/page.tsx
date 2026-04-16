'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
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
import { MessageSquare, Plus, Briefcase, Trash2, Loader2 } from 'lucide-react'
import type { MentorTopic, JobTarget } from '@/types/database'

const TOPICS: { value: MentorTopic; label: string; description: string }[] = [
  { value: 'general_advice', label: 'General Advice', description: 'Career guidance, next steps, strategy' },
  { value: 'weakness_reframing', label: 'Reframe a Weakness', description: 'Turn a gap into a story of growth' },
  { value: 'gap_analysis', label: 'Honest Gap Analysis', description: 'What are you actually missing for this role?' },
  { value: 'confidence_coaching', label: 'Confidence Coaching', description: 'Own your story, build your voice' },
  { value: 'interview_prep', label: 'Interview Prep', description: 'Practice real questions, build strong answers' },
]

interface Conversation {
  id: string
  topic: MentorTopic
  title: string
  updated_at: string
  job_target_id: string | null
}

export default function MentorPage() {
  return (
    <Suspense fallback={<div className="p-6 text-muted-foreground">Loading...</div>}>
      <MentorContent />
    </Suspense>
  )
}

function MentorContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const resumeId = searchParams.get('resume')
  const jobId = searchParams.get('job')
  const topicParam = searchParams.get('topic') as MentorTopic | null

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [jobTarget, setJobTarget] = useState<JobTarget | null>(null)
  const [selectedTopic, setSelectedTopic] = useState<MentorTopic>(topicParam ?? 'general_advice')
  const [starting, setStarting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadConversations()
  }, [])

  useEffect(() => {
    if (jobId) {
      fetch(`/api/job-target/${jobId}`)
        .then(r => r.json())
        .then(data => { if (data.target) setJobTarget(data.target) })
        .catch(() => {})
    } else {
      setJobTarget(null)
    }
  }, [jobId])

  async function loadConversations() {
    setLoading(true)
    try {
      const res = await fetch('/api/mentor')
      const data = await res.json()
      setConversations(data.conversations ?? [])
    } finally {
      setLoading(false)
    }
  }

  async function startConversation() {
    setStarting(true)
    try {
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: selectedTopic,
          related_resume_id: resumeId ?? null,
          job_target_id: jobId ?? null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.push(`/mentor/${data.conversation.id}`)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setStarting(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/mentor/${deleteTarget.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setConversations(prev => prev.filter(c => c.id !== deleteTarget.id))
      toast.success('Session deleted')
      setDeleteTarget(null)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setDeleting(false)
    }
  }

  const topicLabels = Object.fromEntries(TOPICS.map(t => [t.value, t.label]))

  // When in job-scoped mode, only show sessions for that job; otherwise show all
  const filteredConversations = jobId
    ? conversations.filter(c => c.job_target_id === jobId)
    : conversations

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">AI Mentor</h1>
      <p className="text-muted-foreground mb-6">
        An honest career coach that adapts to your personality. Not here to validate — here to help.
      </p>

      {/* Job context banner */}
      {jobTarget && (
        <div className="flex items-start gap-3 border border-primary/30 bg-primary/5 rounded-xl px-4 py-3 mb-6">
          <Briefcase className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-primary">Coaching for a specific role</p>
            <p className="text-sm text-muted-foreground truncate">
              {jobTarget.job_title} at {jobTarget.company_name}
            </p>
          </div>
          <button
            onClick={() => router.push('/mentor')}
            className="ml-auto text-xs text-muted-foreground hover:text-foreground shrink-0"
          >
            Clear
          </button>
        </div>
      )}

      {/* New session */}
      <div className="border rounded-xl p-4 md:p-6 mb-8">
        <h2 className="font-semibold mb-4">Start a new session</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
          {TOPICS.map((t) => (
            <button
              key={t.value}
              onClick={() => setSelectedTopic(t.value)}
              className={`text-left p-3 rounded-lg border transition-all ${
                selectedTopic === t.value
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-border hover:border-primary/40 hover:bg-muted/30'
              }`}
            >
              <div className="font-medium text-sm">{t.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{t.description}</div>
            </button>
          ))}
        </div>
        {resumeId && (
          <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" />
            This session will have context from your recent resume.
          </p>
        )}
        {jobTarget && (
          <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" />
            This session will be tailored to {jobTarget.job_title} at {jobTarget.company_name}.
          </p>
        )}
        <Button onClick={startConversation} disabled={starting}>
          {starting
            ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Starting…</>
            : <><Plus className="w-4 h-4 mr-2" />{`Start ${TOPICS.find(t => t.value === selectedTopic)?.label} session`}</>
          }
        </Button>
      </div>

      {/* Past conversations */}
      <div>
        <h2 className="font-semibold mb-3">
          {jobId ? 'Past sessions for this role' : 'Past sessions'}
        </h2>
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading sessions…
          </div>
        ) : filteredConversations.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {jobId
              ? 'No sessions yet for this role. Start one above.'
              : 'No sessions yet. Start one above.'}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredConversations.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2 p-4 border rounded-xl hover:border-primary/30 hover:bg-muted/20 transition-all"
              >
                {/* Clickable area */}
                <button
                  className="flex-1 min-w-0 text-left"
                  onClick={() => router.push(`/mentor/${c.id}`)}
                >
                  <div className="font-medium text-sm truncate">{c.title}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="text-xs">{topicLabels[c.topic]}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </button>

                {/* Delete button */}
                <button
                  onClick={() => setDeleteTarget(c)}
                  className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                  title="Delete session"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete this session?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleteTarget?.title}&rdquo; and all its messages will be permanently deleted.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />} disabled={deleting}>
              Cancel
            </DialogClose>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting…</>
                : 'Delete session'
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
