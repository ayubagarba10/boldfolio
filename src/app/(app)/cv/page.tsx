'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Upload, FileText, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function CVPage() {
  const router = useRouter()
  const [uploading, setUploading] = useState(false)
  const [cv, setCv] = useState<Record<string, unknown> | null>(null)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({ summary: true })

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/cv/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setCv(data.cv)
      toast.success('CV parsed successfully!')
    } catch (e) {
      toast.error((e as Error).message ?? 'Upload failed')
    } finally {
      setUploading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
    disabled: uploading,
  })

  const parsed = cv?.parsed_content as Record<string, unknown> | null

  function toggleSection(key: string) {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">Upload Your CV</h1>
      <p className="text-muted-foreground mb-8">Upload a PDF or Word document. The AI will parse and structure it for resume generation.</p>

      {!cv ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'
          } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <input {...getInputProps()} />
          <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Upload className="w-6 h-6 text-primary" />
          </div>
          <p className="font-medium text-lg mb-1">
            {uploading ? 'Parsing your CV...' : isDragActive ? 'Drop it here' : 'Drop your CV here'}
          </p>
          <p className="text-muted-foreground text-sm mb-4">PDF or Word (.docx) up to 10MB</p>
          {!uploading && <Button variant="outline" size="sm">Browse files</Button>}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <div>
              <div className="font-medium text-sm">CV parsed successfully</div>
              <div className="text-xs text-muted-foreground">{cv.file_name as string}</div>
            </div>
            <Button variant="outline" size="sm" className="ml-auto" onClick={() => setCv(null)}>
              Replace
            </Button>
          </div>

          {parsed && (
            <div className="border rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-muted/30 border-b font-medium text-sm">Parsed Content</div>

              {/* Contact */}
              {!!parsed.contact && (
                <div className="border-b">
                  <button
                    onClick={() => toggleSection('contact')}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
                  >
                    <span className="font-medium text-sm">Contact Info</span>
                    {expandedSections.contact ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedSections.contact && (
                    <div className="px-4 pb-3 grid grid-cols-2 gap-2 text-sm">
                      {Object.entries(parsed.contact as Record<string, string>).filter(([, v]) => v).map(([k, v]) => (
                        <div key={k}>
                          <span className="text-muted-foreground capitalize">{k}: </span>
                          <span>{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Summary */}
              {!!parsed.summary && (
                <div className="border-b">
                  <button
                    onClick={() => toggleSection('summary')}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
                  >
                    <span className="font-medium text-sm">Summary</span>
                    {expandedSections.summary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedSections.summary && (
                    <p className="px-4 pb-3 text-sm text-muted-foreground">{parsed.summary as string}</p>
                  )}
                </div>
              )}

              {/* Experience */}
              {Array.isArray(parsed.experience) && parsed.experience.length > 0 && (
                <div className="border-b">
                  <button
                    onClick={() => toggleSection('experience')}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
                  >
                    <span className="font-medium text-sm">Experience ({(parsed.experience as unknown[]).length})</span>
                    {expandedSections.experience ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedSections.experience && (
                    <div className="px-4 pb-3 space-y-3">
                      {(parsed.experience as Record<string, string>[]).map((exp, i) => (
                        <div key={i} className="text-sm">
                          <div className="font-medium">{exp.title}</div>
                          <div className="text-muted-foreground">{exp.company} · {exp.start_date}–{exp.current ? 'Present' : exp.end_date}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Skills */}
              {!!parsed.skills && (
                <div>
                  <button
                    onClick={() => toggleSection('skills')}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
                  >
                    <span className="font-medium text-sm">Skills</span>
                    {expandedSections.skills ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {expandedSections.skills && (
                    <div className="px-4 pb-3 flex flex-wrap gap-1.5">
                      {[
                        ...((parsed.skills as Record<string, string[]>).technical ?? []),
                        ...((parsed.skills as Record<string, string[]>).tools ?? []),
                      ].map((skill, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{skill}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <Button onClick={() => router.push('/knowledge-base')}>
              <FileText className="w-4 h-4 mr-2" />
              Add projects to Knowledge Base
            </Button>
            <Button variant="outline" onClick={() => router.push('/job-target')}>
              Start building a resume
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
