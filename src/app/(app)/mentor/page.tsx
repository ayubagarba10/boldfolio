'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { MessageSquare, Plus } from 'lucide-react'
import type { MentorTopic } from '@/types/database'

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
  const topicParam = searchParams.get('topic') as MentorTopic | null

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedTopic, setSelectedTopic] = useState<MentorTopic>(topicParam ?? 'general_advice')
  const [starting, setStarting] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadConversations()
  }, [])

  async function loadConversations() {
    setLoading(true)
    const res = await fetch('/api/mentor')
    const data = await res.json()
    setConversations(data.conversations ?? [])
    setLoading(false)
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

  const topicLabels = Object.fromEntries(TOPICS.map(t => [t.value, t.label]))

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">AI Mentor</h1>
      <p className="text-muted-foreground mb-8">
        An honest career coach that adapts to your personality. Not here to validate — here to help.
      </p>

      {/* New session */}
      <div className="border rounded-xl p-6 mb-8">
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
        <Button onClick={startConversation} disabled={starting}>
          <Plus className="w-4 h-4 mr-2" />
          {starting ? 'Starting...' : `Start ${TOPICS.find(t => t.value === selectedTopic)?.label} session`}
        </Button>
      </div>

      {/* Past conversations */}
      <div>
        <h2 className="font-semibold mb-3">Past sessions</h2>
        {loading ? (
          <p className="text-muted-foreground text-sm">Loading...</p>
        ) : conversations.length === 0 ? (
          <p className="text-muted-foreground text-sm">No sessions yet. Start one above.</p>
        ) : (
          <div className="space-y-2">
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => router.push(`/mentor/${c.id}`)}
                className="w-full text-left flex items-center justify-between p-4 border rounded-xl hover:border-primary/30 hover:bg-muted/20 transition-all"
              >
                <div>
                  <div className="font-medium text-sm">{c.title}</div>
                  <Badge variant="secondary" className="text-xs mt-1">{topicLabels[c.topic]}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(c.updated_at).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
