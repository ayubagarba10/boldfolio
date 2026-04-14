'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { Link2, FileText, Loader2, Plus, Trash2, FileEdit, MessageSquare, Briefcase } from 'lucide-react'
import type { JobTarget } from '@/types/database'

export default function JobTargetPage() {
  const router = useRouter()
  const [targets, setTargets] = useState<JobTarget[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Form state
  const [jobTitle, setJobTitle] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [jobUrl, setJobUrl] = useState('')
  const [jobText, setJobText] = useState('')
  const [parsedRequirements, setParsedRequirements] = useState<Record<string, string[]> | null>(null)
  const [fetchingUrl, setFetchingUrl] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadTargets()
  }, [])

  async function loadTargets() {
    setLoading(true)
    try {
      const res = await fetch('/api/job-target')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setTargets(data.targets ?? [])
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  async function handleFetchUrl() {
    if (!jobUrl.trim()) return
    setFetchingUrl(true)
    try {
      const res = await fetch('/api/job-target/parse-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: jobUrl }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setJobText(data.text)
      toast.success('Job description fetched')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setFetchingUrl(false)
    }
  }

  async function handleSubmit() {
    if (!jobText.trim()) { toast.error('Please add a job description'); return }
    setSubmitting(true)
    try {
      const res = await fetch('/api/job-target', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_title: jobTitle, company_name: companyName, job_url: jobUrl || null, job_description_text: jobText }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      const newTarget = data.target as JobTarget
      setTargets(prev => [newTarget, ...prev])
      setParsedRequirements(newTarget.parsed_requirements as Record<string, string[]> | null)
      setShowForm(false)
      resetForm()

      // Offer to generate resume immediately
      toast.success(`"${newTarget.job_title}" saved!`, {
        action: {
          label: 'Generate Resume',
          onClick: () => router.push(`/resume/new?job=${newTarget.id}`),
        },
        duration: 8000,
      })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/job-target/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setTargets(prev => prev.filter(t => t.id !== id))
      toast.success('Job target deleted')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setDeletingId(null)
    }
  }

  function resetForm() {
    setJobTitle('')
    setCompanyName('')
    setJobUrl('')
    setJobText('')
    setParsedRequirements(null)
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Job Targets</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Save job postings you want to apply to. Generate tailored resumes for each.
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add New Target
          </Button>
        )}
      </div>

      {/* Add Target Form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">New Job Target</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Job Title</label>
                <Input placeholder="e.g. Frontend Engineer" value={jobTitle} onChange={e => setJobTitle(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Company</label>
                <Input placeholder="e.g. Acme Corp" value={companyName} onChange={e => setCompanyName(e.target.value)} />
              </div>
            </div>

            <Tabs defaultValue="paste">
              <TabsList className="mb-3">
                <TabsTrigger value="paste" className="gap-2"><FileText className="w-4 h-4" />Paste description</TabsTrigger>
                <TabsTrigger value="url" className="gap-2"><Link2 className="w-4 h-4" />Fetch from URL</TabsTrigger>
              </TabsList>
              <TabsContent value="paste">
                <Textarea
                  placeholder="Paste the full job description here..."
                  value={jobText}
                  onChange={e => setJobText(e.target.value)}
                  rows={10}
                  className="text-sm"
                />
              </TabsContent>
              <TabsContent value="url" className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="https://careers.company.com/job/12345"
                    value={jobUrl}
                    onChange={e => setJobUrl(e.target.value)}
                    type="url"
                  />
                  <Button variant="outline" onClick={handleFetchUrl} disabled={fetchingUrl || !jobUrl.trim()}>
                    {fetchingUrl ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Fetch'}
                  </Button>
                </div>
                {jobText && (
                  <div className="border rounded-lg p-3 bg-muted/30">
                    <p className="text-sm text-muted-foreground mb-1">Fetched ({jobText.length.toLocaleString()} chars)</p>
                    <p className="text-sm line-clamp-2">{jobText.slice(0, 200)}…</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            {parsedRequirements && (
              <div className="border rounded-xl p-4 bg-muted/20">
                <p className="font-medium text-sm mb-3">Parsed Requirements</p>
                {(parsedRequirements.required_skills?.length ?? 0) > 0 && (
                  <div className="mb-3">
                    <p className="text-xs text-muted-foreground mb-1.5">Required Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedRequirements.required_skills.map((s, i) => (
                        <Badge key={i} variant="default" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {(parsedRequirements.nice_to_have?.length ?? 0) > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Nice to Have</p>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedRequirements.nice_to_have.map((s, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button onClick={handleSubmit} disabled={submitting || !jobText.trim()}>
                {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</> : 'Save Job Target'}
              </Button>
              <Button variant="outline" onClick={() => { setShowForm(false); resetForm() }}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Targets List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading job targets…
        </div>
      ) : targets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Briefcase className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="font-medium text-muted-foreground mb-1">No job targets yet</p>
          <p className="text-sm text-muted-foreground mb-6">
            Add a job posting to get a tailored resume and gap analysis.
          </p>
          {!showForm && (
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Target
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {targets.map(target => (
            <Card key={target.id} className="group">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">
                      {target.job_title || 'Untitled Role'}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {target.company_name || 'Unknown Company'} · Added {formatDate(target.created_at)}
                    </p>
                    {target.parsed_requirements && (() => {
                      const reqs = target.parsed_requirements as Record<string, string[]>
                      const skills = reqs.required_skills?.slice(0, 4) ?? []
                      return skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {skills.map((s, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{s}</Badge>
                          ))}
                          {(reqs.required_skills?.length ?? 0) > 4 && (
                            <Badge variant="outline" className="text-xs">+{(reqs.required_skills?.length ?? 0) - 4} more</Badge>
                          )}
                        </div>
                      ) : null
                    })()}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => router.push(`/mentor`)}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Coaching
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1.5"
                      onClick={() => router.push(`/resume/new?job=${target.id}`)}
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      Generate Resume
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 px-2"
                      onClick={() => handleDelete(target.id)}
                      disabled={deletingId === target.id}
                    >
                      {deletingId === target.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Trash2 className="w-4 h-4" />
                      }
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
