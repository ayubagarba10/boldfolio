'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { Lock } from 'lucide-react'

const PERSONALITY_TYPES = ['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP']

export default function ProfilePage() {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/profile').then(r => r.json()).then(data => {
      setProfile(data.profile)
      setEmail(data.email ?? '')
      setLoading(false)
    })
  }, [])

  function update(key: string, value: unknown) {
    setProfile(prev => ({ ...prev, [key]: value }))
  }

  async function handleSave() {
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success('Profile saved')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="p-6 text-muted-foreground">Loading...</div>
  if (!profile) return <div className="p-6 text-muted-foreground">Profile not found</div>

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">Your Profile</h1>
      <p className="text-muted-foreground mb-8">This is what the AI mentor and resume builder knows about you.</p>

      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Full Name</label>
            <Input value={profile.name as string ?? ''} onChange={e => update('name', e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Email</label>
            <Input value={email} disabled className="bg-muted" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Career Objective</label>
          <Textarea
            placeholder="What kind of role or impact are you aiming for?"
            value={profile.career_objective as string ?? ''}
            onChange={e => update('career_objective', e.target.value)}
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Personality Type</label>
            <Select value={profile.personality_type as string ?? ''} onValueChange={v => update('personality_type', v)}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {PERSONALITY_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Communication Style</label>
            <Select value={profile.communication_style as string ?? ''} onValueChange={v => update('communication_style', v)}>
              <SelectTrigger><SelectValue placeholder="Select style" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="direct">Direct — tell me the truth</SelectItem>
                <SelectItem value="analytical">Analytical — give me data</SelectItem>
                <SelectItem value="empathetic">Empathetic — acknowledge first</SelectItem>
                <SelectItem value="big_picture">Big Picture — vision first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block">Strengths</label>
          <Textarea
            placeholder="List your strengths, one per line or comma-separated"
            value={(profile.strengths as string[] ?? []).join('\n')}
            onChange={e => update('strengths', e.target.value.split(/[,\n]/).map(s => s.trim()).filter(Boolean))}
            rows={3}
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
            Weaknesses / Areas to Improve
            <Badge variant="outline" className="text-xs gap-1">
              <Lock className="w-2.5 h-2.5" />Private
            </Badge>
          </label>
          <Textarea
            placeholder="This is private. Only used to help your AI mentor coach you honestly."
            value={(profile.weaknesses as string[] ?? []).join('\n')}
            onChange={e => update('weaknesses', e.target.value.split(/[,\n]/).map(s => s.trim()).filter(Boolean))}
            rows={2}
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
            Fears / Concerns About Job Search
            <Badge variant="outline" className="text-xs gap-1">
              <Lock className="w-2.5 h-2.5" />Private
            </Badge>
          </label>
          <Textarea
            placeholder="What worries you? This helps the mentor address your specific concerns."
            value={(profile.fears as string[] ?? []).join('\n')}
            onChange={e => update('fears', e.target.value.split(/[,\n]/).map(s => s.trim()).filter(Boolean))}
            rows={2}
          />
        </div>

        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </Button>
      </div>
    </div>
  )
}
