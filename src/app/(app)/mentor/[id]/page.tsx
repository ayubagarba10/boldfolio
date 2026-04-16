'use client'

import { useState, useEffect, useRef, use } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Send, ArrowLeft, Bot, User } from 'lucide-react'
import Link from 'next/link'
import { MarkdownMessage } from '@/components/ui/markdown-message'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

interface Conversation {
  id: string
  topic: string
  title: string
  messages: Message[]
}

export default function MentorConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadConversation()
  }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  async function loadConversation() {
    const res = await fetch(`/api/mentor/${id}`)
    if (!res.ok) return
    const data = await res.json()
    setConversation(data.conversation)
    setMessages(data.conversation.messages ?? [])
  }

  async function sendMessage() {
    if (!input.trim() || streaming) return
    const userMessage = input.trim()
    setInput('')

    setMessages(prev => [...prev, {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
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

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b px-6 py-4 flex items-center gap-3">
        <Link href="/mentor">
          <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div>
          <div className="font-semibold">{conversation?.title ?? 'Coaching Session'}</div>
          {conversation?.topic && (
            <Badge variant="secondary" className="text-xs mt-0.5">
              {conversation.topic.replace(/_/g, ' ')}
            </Badge>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-6">
        {/* AI transparency disclaimer */}
        <div className="text-xs text-muted-foreground bg-muted/30 border rounded-lg px-3 py-2">
          <strong>Note:</strong> I&apos;m an AI mentor. I can give you honest, structured coaching based on your profile — but I can&apos;t replace years of knowing you personally. Take my advice as one informed perspective.
        </div>

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              msg.role === 'assistant' ? 'bg-primary text-primary-foreground' : 'bg-muted'
            }`}>
              {msg.role === 'assistant' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>
            <div className={`${msg.role === 'assistant' ? 'max-w-[90%]' : 'max-w-[80%]'} rounded-xl px-4 py-3 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground'
            }`}>
              {msg.role === 'assistant'
                ? <MarkdownMessage content={msg.content} />
                : msg.content
              }
            </div>
          </div>
        ))}

        {/* Streaming message */}
        {streaming && streamingContent && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-primary text-primary-foreground">
              <Bot className="w-4 h-4" />
            </div>
            <div className="max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed bg-muted">
              <MarkdownMessage content={streamingContent} />
              <span className="inline-block w-1.5 h-4 ml-0.5 bg-foreground animate-pulse rounded-sm" />
            </div>
          </div>
        )}

        {streaming && !streamingContent && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-primary text-primary-foreground">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-muted rounded-xl px-4 py-3">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t px-4 py-4 md:px-6">
        <div className="flex gap-3 max-w-3xl mx-auto">
          <Textarea
            placeholder="Ask your mentor anything..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            className="resize-none"
            disabled={streaming}
          />
          <Button onClick={sendMessage} disabled={streaming || !input.trim()} className="self-end px-4">
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground text-center mt-2">Press Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  )
}
