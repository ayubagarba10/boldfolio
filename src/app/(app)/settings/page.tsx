'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { CheckCircle, Eye, EyeOff } from 'lucide-react'
import type { LlmProvider } from '@/types/database'

const PROVIDERS: {
  id: LlmProvider
  name: string
  description: string
  envKey: string
  strengths: string
}[] = [
  { id: 'claude', name: 'Claude (Anthropic)', description: 'claude-sonnet-4-6', envKey: 'ANTHROPIC_API_KEY', strengths: 'Best for nuanced writing, long context, reasoning' },
  { id: 'gpt4', name: 'GPT-4o (OpenAI)', description: 'gpt-4o', envKey: 'OPENAI_API_KEY', strengths: 'Strong reasoning, widely used, good for structured JSON' },
  { id: 'gemini', name: 'Gemini 1.5 Pro (Google)', description: 'gemini-1.5-pro', envKey: 'GOOGLE_GENERATIVE_AI_API_KEY', strengths: 'Very long context window, competitive quality' },
  { id: 'perplexity', name: 'Perplexity Sonar', description: 'llama-3.1-sonar-large-128k-online', envKey: 'PERPLEXITY_API_KEY', strengths: 'Online search + LLM, good for current job market info' },
]

export default function SettingsPage() {
  const [preferredLlm, setPreferredLlm] = useState<LlmProvider>('claude')
  const [apiKeys, setApiKeys] = useState<Record<string, string>>({})
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/profile').then(r => r.json()).then(data => {
      setPreferredLlm(data.profile?.preferred_llm ?? 'claude')
      setApiKeys(data.profile?.user_api_keys ?? {})
      setLoading(false)
    })
  }, [])

  function updateKey(provider: string, value: string) {
    setApiKeys(prev => ({ ...prev, [provider]: value }))
  }

  function toggleShow(provider: string) {
    setShowKeys(prev => ({ ...prev, [provider]: !prev[provider] }))
  }

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferred_llm: preferredLlm, user_api_keys: apiKeys }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success('Settings saved')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="p-6 text-muted-foreground">Loading...</div>

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">LLM Settings</h1>
      <p className="text-muted-foreground mb-8">
        Choose your preferred AI model. The app uses the system API keys by default — add your own to use your quota.
      </p>

      <div className="space-y-4 mb-8">
        {PROVIDERS.map((p) => (
          <div
            key={p.id}
            className={`border rounded-xl p-4 cursor-pointer transition-all ${
              preferredLlm === p.id
                ? 'border-primary ring-1 ring-primary bg-primary/3'
                : 'hover:border-primary/30'
            }`}
            onClick={() => setPreferredLlm(p.id)}
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-semibold flex items-center gap-2">
                  {p.name}
                  {preferredLlm === p.id && <CheckCircle className="w-4 h-4 text-primary" />}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{p.description}</div>
              </div>
              {preferredLlm === p.id && <Badge variant="default" className="text-xs">Active</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">{p.strengths}</p>

            {/* API key input */}
            <div className="mt-3" onClick={e => e.stopPropagation()}>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Your API key (optional — uses system key if empty)
              </label>
              <div className="flex gap-2">
                <Input
                  type={showKeys[p.id] ? 'text' : 'password'}
                  placeholder={`${p.envKey}...`}
                  value={apiKeys[p.id] ?? ''}
                  onChange={e => updateKey(p.id, e.target.value)}
                  className="text-xs h-8"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2"
                  onClick={() => toggleShow(p.id)}
                >
                  {showKeys[p.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save settings'}
      </Button>
    </div>
  )
}
