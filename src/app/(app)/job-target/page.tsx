'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Link2, FileText, Loader2 } from 'lucide-react'

export default function JobTargetPage() {
  const router = useRouter()
  const [jobTitle, setJobTitle] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [jobUrl, setJobUrl] = useState('')
  const [jobText, setJobText] = useState('')
  const [parsedRequirements, setParsedRequirements] = useState<Record<string, string[]> | null>(null)
  const [fetchingUrl, setFetchingUrl] = useState(false)
  const [submitting, setSubmitting] = useState(false)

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
      setParsedRequirements(data.target.parsed_requirements)
      toast.success('Job target saved!')
      // Navigate to resume generation
      setTimeout(() => router.push(`/resume/new?job=${data.target.id}`), 1000)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">Add Job Target</h1>
      <p className="text-muted-foreground mb-8">Paste the job description or provide a URL. The AI will parse what they&apos;re looking for.</p>

      <div className="space-y-4 mb-6">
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
      </div>

      <Tabs defaultValue="paste">
        <TabsList className="mb-4">
          <TabsTrigger value="paste" className="gap-2"><FileText className="w-4 h-4" />Paste description</TabsTrigger>
          <TabsTrigger value="url" className="gap-2"><Link2 className="w-4 h-4" />Fetch from URL</TabsTrigger>
        </TabsList>

        <TabsContent value="paste">
          <Textarea
            placeholder="Paste the full job description here..."
            value={jobText}
            onChange={e => setJobText(e.target.value)}
            rows={12}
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
              <p className="text-sm text-muted-foreground mb-2">Fetched text ({jobText.length.toLocaleString()} chars)</p>
              <p className="text-sm line-clamp-3">{jobText.slice(0, 200)}...</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {parsedRequirements && (
        <div className="mt-4 border rounded-xl p-4 bg-muted/20">
          <p className="font-medium text-sm mb-3">Parsed Requirements</p>
          {parsedRequirements.required_skills?.length > 0 && (
            <div className="mb-3">
              <p className="text-xs text-muted-foreground mb-1.5">Required Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {parsedRequirements.required_skills.map((s, i) => (
                  <Badge key={i} variant="default" className="text-xs">{s}</Badge>
                ))}
              </div>
            </div>
          )}
          {parsedRequirements.nice_to_have?.length > 0 && (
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

      <div className="mt-6">
        <Button onClick={handleSubmit} disabled={submitting || !jobText.trim()} size="lg">
          {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving &amp; parsing...</> : 'Save and build resume'}
        </Button>
      </div>
    </div>
  )
}
