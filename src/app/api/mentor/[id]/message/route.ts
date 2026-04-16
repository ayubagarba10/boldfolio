import { createClient } from '@/lib/supabase/server'
import { getLLMProvider } from '@/lib/llm'
import { buildMentorSystemPrompt, buildMentorTopicPrompt } from '@/lib/prompts/mentor'
import { buildJobContextString } from '@/app/api/mentor/route'
import type { MentorTopic } from '@/types/database'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { message } = await request.json()
  if (!message?.trim()) return new Response('Message is required', { status: 400 })

  const [{ data: conversation }, { data: profile }] = await Promise.all([
    supabase.from('mentor_conversations').select('*').eq('id', id).eq('user_id', user.id).single(),
    supabase.from('user_profiles').select('*').eq('id', user.id).single(),
  ])

  if (!conversation || !profile) return new Response('Not found', { status: 404 })

  const existingMessages = (conversation.messages as { role: string; content: string }[]) ?? []

  // Re-inject the stored job context snapshot on every message so the AI
  // stays anchored to the specific role throughout the entire conversation.
  // job_context_snapshot may be null if the column migration hasn't run yet — handled gracefully.
  const jobContextSnapshot = (conversation.job_context_snapshot ?? null) as Record<string, unknown> | null
  const jobContextString = jobContextSnapshot ? buildJobContextString(jobContextSnapshot) : ''

  const systemPrompt = buildMentorSystemPrompt(profile, undefined, jobContextString)
  const topicContext = buildMentorTopicPrompt(conversation.topic as MentorTopic, jobContextSnapshot)

  const llm = getLLMProvider(profile.preferred_llm, profile.user_api_keys as Record<string, string> ?? {})

  // Build conversation history for LLM
  const llmMessages = [
    { role: 'system' as const, content: `${systemPrompt}\n\n${topicContext}` },
    ...existingMessages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user' as const, content: message },
  ]

  // Stream response via SSE
  const encoder = new TextEncoder()
  let fullResponse = ''

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const tokenStream = await llm.stream({
          messages: llmMessages,
          temperature: 0.7,
          maxTokens: 1000,
        })

        const reader = tokenStream.getReader()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          fullResponse += value
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: value })}\n\n`))
        }

        // Save both messages to DB after streaming completes
        const updatedMessages = [
          ...existingMessages,
          { role: 'user', content: message, timestamp: new Date().toISOString() },
          { role: 'assistant', content: fullResponse, timestamp: new Date().toISOString() },
        ]

        await supabase
          .from('mentor_conversations')
          .update({ messages: updatedMessages, updated_at: new Date().toISOString() })
          .eq('id', id)

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`))
      } catch (e) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: (e as Error).message })}\n\n`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
