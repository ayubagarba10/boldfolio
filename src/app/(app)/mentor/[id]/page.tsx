'use client'

import { useState, useEffect, useRef, use } from 'react'
import { toast } from 'sonner'
import { Send, ArrowLeft, Bot, User, Check } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { InkButton } from '@/components/ink/button'
import { InkTextarea } from '@/components/ink/field'
import { InkBadge } from '@/components/ink/badge'
import { InkMarkdownMessage } from '@/components/ink/markdown-message'
import { HopGroup } from '@/components/ink/hop-group'
import { IndeterminateBar, SkeletonShimmer, TypingDots } from '@/components/ink/loading'
import { MENTOR_TOPIC_LABELS } from '@/lib/mentor-topic-labels'
import type { MentorTopic } from '@/types/database'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  /** Set on messages appended in this session, so only they play the entrance animation. */
  animate?: boolean
}

interface Conversation {
  id: string
  topic: string
  title: string
  messages: Message[]
}

/** Keeps an element mounted for `ms` after `show` turns false, so it can fade out. */
function usePresence(show: boolean, ms: number, instant: boolean) {
  const [mounted, setMounted] = useState(show)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (show) {
      setMounted(true)
      setLeaving(false)
      return
    }
    if (instant) {
      setMounted(false)
      setLeaving(false)
      return
    }
    setLeaving(true)
    const t = setTimeout(() => {
      setMounted(false)
      setLeaving(false)
    }, ms)
    return () => clearTimeout(t)
  }, [show, ms, instant])

  return { mounted: mounted || show, leaving: leaving && !show }
}

const COLUMN = 'mx-auto w-full max-w-[720px] px-4 min-[769px]:px-6'
const BUBBLE_RADIUS = 'rounded-ink-lg'

export default function MentorConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [sentFlash, setSentFlash] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const typing = usePresence(streaming && !streamingContent, 150, streamingContent.length > 0)

  useEffect(() => {
    loadConversation()
  }, [id])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    bottomRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
  }, [messages, streamingContent])

  async function loadConversation() {
    try {
      const res = await fetch(`/api/mentor/${id}`)
      if (!res.ok) return
      const data = await res.json()
      setConversation(data.conversation)
      setMessages(data.conversation.messages ?? [])
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage() {
    if (!input.trim() || streaming) return
    const userMessage = input.trim()
    setInput('')

    setSentFlash(true)
    setTimeout(() => setSentFlash(false), 1400)

    setMessages(prev => [...prev, {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
      animate: true,
    }])

    setStreaming(true)
    setStreamingContent('')

    try {
      const res = await fetch(`/api/mentor/${id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      })

      if (!res.ok || !res.body) throw new Error('Stream failed')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(l => l.startsWith('data: '))
        for (const line of lines) {
          try {
            const data = JSON.parse(line.slice(6))
            if (data.token) {
              accumulated += data.token
              setStreamingContent(accumulated)
            }
            if (data.done) {
              setMessages(prev => [...prev, {
                role: 'assistant',
                content: accumulated,
                timestamp: new Date().toISOString(),
                // A streamed reply already animated in as it streamed; don't replay it.
                animate: accumulated.length === 0,
              }])
              setStreamingContent('')
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (e) {
      toast.error('Failed to send message')
      setStreamingContent('')
    } finally {
      setStreaming(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const topicLabel = conversation?.topic
    ? MENTOR_TOPIC_LABELS[conversation.topic as MentorTopic] ?? conversation.topic.replace(/_/g, ' ')
    : null

  const avatar = (role: Message['role']) => (
    <div className={cn(
      'ink-avatar flex size-8 shrink-0 items-center justify-center',
      role === 'assistant' ? 'bg-ink-primary text-ink-on-primary' : 'bg-ink-bg text-ink-text'
    )}>
      {role === 'assistant' ? <Bot className="size-4" /> : <User className="size-4" />}
    </div>
  )

  const mentorBubble = 'min-w-0 max-w-full overflow-hidden border border-ink-border bg-ink-bg px-4 py-4 min-[769px]:px-5 text-sm leading-relaxed text-ink-text rounded-bl-ink-sm ' + BUBBLE_RADIUS

  return (
    <div className="flex h-[calc(100dvh-var(--bottom-nav-height))] min-[769px]:h-dvh flex-col bg-ink-surface">
      {/* Header */}
      <header className="relative shrink-0 border-b border-ink-border bg-ink-bg">
        {streaming && <IndeterminateBar />}
        <div className={cn(COLUMN, 'flex min-h-16 items-center gap-3 py-2')}>
          <HopGroup className="shrink-0">
            <InkButton
              variant="ghost"
              size="icon"
              data-hop
              nativeButton={false}
              render={<Link href="/mentor" />}
            >
              <span className="ink-relay">
                <ArrowLeft />
                <ArrowLeft />
              </span>
            </InkButton>
          </HopGroup>
          <div className="min-w-0">
            <div className="truncate font-semibold">{conversation?.title ?? 'Coaching Session'}</div>
            {topicLabel && (
              <InkBadge className="mt-0.5">{topicLabel}</InkBadge>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={cn(COLUMN, 'pb-6 pt-8')}>
          {/* AI transparency disclaimer */}
          <div className="rounded-ink-md border border-ink-border bg-ink-bg px-3 py-2 text-xs text-ink-text-muted">
            <strong>Note:</strong> I&apos;m an AI mentor. I can give you honest, structured coaching based on your profile — but I can&apos;t replace years of knowing you personally. Take my advice as one informed perspective.
          </div>

          {loading && (
            <div aria-hidden="true">
              <div className="mt-6 flex gap-3">
                <SkeletonShimmer className="size-8 shrink-0 rounded-ink-full" />
                <SkeletonShimmer className={cn('h-24 w-[85%] border border-ink-border rounded-bl-ink-sm', BUBBLE_RADIUS)} />
              </div>
              <div className="mt-6 flex flex-row-reverse gap-3">
                <SkeletonShimmer className="size-8 shrink-0 rounded-ink-full" />
                <div className="ink-skeleton ink-skeleton--dark h-12 w-[60%] rounded-br-ink-sm" />
              </div>
              <div className="mt-6 flex gap-3">
                <SkeletonShimmer className="size-8 shrink-0 rounded-ink-full" />
                <SkeletonShimmer className={cn('h-32 w-[90%] border border-ink-border rounded-bl-ink-sm', BUBBLE_RADIUS)} />
              </div>
            </div>
          )}

          {messages.map((msg, i) => {
            const senderChanged = i === 0 || messages[i - 1].role !== msg.role
            return (
              <div
                key={i}
                className={cn(
                  'flex gap-3',
                  i === 0 ? 'mt-6' : senderChanged ? 'mt-6' : 'mt-3',
                  msg.role === 'user' && 'flex-row-reverse',
                  msg.animate && 'ink-msg-enter'
                )}
              >
                {avatar(msg.role)}
                {msg.role === 'assistant' ? (
                  <div className={mentorBubble}>
                    <InkMarkdownMessage content={msg.content} />
                  </div>
                ) : (
                  <div className={cn(
                    'max-w-[80%] max-[768px]:max-w-[85%] bg-ink-primary px-4 py-3 text-sm leading-relaxed text-ink-on-primary rounded-br-ink-sm',
                    BUBBLE_RADIUS
                  )}>
                    {msg.content}
                  </div>
                )}
              </div>
            )
          })}

          {/* Streaming message */}
          {streaming && streamingContent && (
            <div className={cn('ink-msg-enter flex gap-3', messages[messages.length - 1]?.role === 'assistant' ? 'mt-3' : 'mt-6')}>
              {avatar('assistant')}
              <div className={mentorBubble}>
                <InkMarkdownMessage content={streamingContent} />
                <span className="ml-0.5 inline-block h-4 w-1.5 rounded-ink-sm bg-ink-text motion-safe:animate-pulse" />
              </div>
            </div>
          )}

          {typing.mounted && (
            <div
              className={cn('ink-fade flex gap-3', messages[messages.length - 1]?.role === 'assistant' ? 'mt-3' : 'mt-6')}
              data-leaving={typing.leaving ? '' : undefined}
            >
              {avatar('assistant')}
              <div className={cn('border border-ink-border bg-ink-bg px-4 py-4 rounded-bl-ink-sm', BUBBLE_RADIUS)}>
                <TypingDots />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 border-t border-ink-border bg-ink-bg py-3 min-[769px]:py-4">
        <div className={COLUMN}>
          <div className="flex items-end gap-3">
            <InkTextarea
              placeholder="Ask your mentor anything..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              className="resize-none"
              disabled={streaming}
            />
            <InkButton
              size="icon"
              onClick={sendMessage}
              disabled={streaming || !input.trim()}
              className="ink-send shrink-0"
              data-sent={sentFlash ? '' : undefined}
            >
              <Send />
              <Check />
            </InkButton>
          </div>
          <p className="mt-2 text-center text-xs text-ink-text-muted">Press Enter to send · Shift+Enter for newline</p>
        </div>
      </div>
    </div>
  )
}
