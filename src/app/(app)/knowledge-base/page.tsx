'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, BookOpen, Upload } from 'lucide-react'
import type { KnowledgeBaseItem } from '@/types/database'

const TYPE_LABELS: Record<string, string> = {
  project: 'Project',
  achievement: 'Achievement',
  context_note: 'Context Note',
  file: 'File',
  link: 'Link',
}

const TYPE_COLORS: Record<string, string> = {
  project: 'bg-blue-100 text-blue-800',
  achievement: 'bg-green-100 text-green-800',
  context_note: 'bg-yellow-100 text-yellow-800',
  file: 'bg-purple-100 text-purple-800',
  link: 'bg-orange-100 text-orange-800',
}

function ItemForm({
  initial,
  onSave,
  onClose,
}: {
  initial?: Partial<KnowledgeBaseItem>
  onSave: (data: Partial<KnowledgeBaseItem>) => Promise<void>
  onClose: () => void
}) {
  const [type, setType] = useState(initial?.type ?? 'project')
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [attachmentUrl, setAttachmentUrl] = useState(initial?.attachment_url ?? '')
  const [saving, setSaving] = useState(false)
  const [parsing, setParsing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setParsing(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/knowledge-base/parse-doc', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to parse file')
      setDescription(data.text)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setParsing(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleSave() {
    if (!title.trim()) { toast.error('Title is required'); return }
    setSaving(true)
    try {
      await onSave({ type: type as KnowledgeBaseItem['type'], title: title.trim(), description: description.trim(), attachment_url: attachmentUrl || null })
      onClose()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium mb-1.5 block">Type</label>
        <Select value={type} onValueChange={(v) => { if (v) setType(v) }}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(TYPE_LABELS).map(([v, l]) => (
              <SelectItem key={v} value={v}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="text-sm font-medium mb-1.5 block">Title *</label>
        <Input placeholder="e.g. Built a full-stack expense tracker" value={title} onChange={e => setTitle(e.target.value)} />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium">Description</label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={parsing}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50 transition-colors"
          >
            <Upload className="w-3 h-3" />
            {parsing ? 'Parsing…' : 'Upload doc'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
        <Textarea
          placeholder="Be specific — what did you build, what problem did it solve, what was the impact? Use numbers where you can."
          value={description}
          onChange={e => setDescription(e.target.value)}
          className="max-h-40 resize-y"
        />
      </div>
      <div>
        <label className="text-sm font-medium mb-1.5 block">Link / URL (optional)</label>
        <Input placeholder="https://github.com/..." value={attachmentUrl} onChange={e => setAttachmentUrl(e.target.value)} />
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
      </div>
    </div>
  )
}

export default function KnowledgeBasePage() {
  const [items, setItems] = useState<KnowledgeBaseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [addOpen, setAddOpen] = useState(false)
  const [editItem, setEditItem] = useState<KnowledgeBaseItem | null>(null)

  useEffect(() => {
    loadItems()
  }, [])

  async function loadItems() {
    setLoading(true)
    const res = await fetch('/api/knowledge-base')
    const data = await res.json()
    setItems(data.items ?? [])
    setLoading(false)
  }

  async function handleAdd(data: Partial<KnowledgeBaseItem>) {
    const res = await fetch('/api/knowledge-base', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error((await res.json()).error)
    toast.success('Added to knowledge base')
    await loadItems()
  }

  async function handleEdit(data: Partial<KnowledgeBaseItem>) {
    if (!editItem) return
    const res = await fetch(`/api/knowledge-base/${editItem.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error((await res.json()).error)
    toast.success('Updated')
    await loadItems()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this item?')) return
    const res = await fetch(`/api/knowledge-base/${id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Failed to delete'); return }
    toast.success('Deleted')
    setItems(prev => prev.filter(i => i.id !== id))
  }

  const filtered = filter === 'all' ? items : items.filter(i => i.type === filter)

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1">Your projects, achievements, and context — this is what the AI uses to build your resume.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}><Plus className="w-4 h-4 mr-2" />Add item</Button>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Add to Knowledge Base</DialogTitle></DialogHeader>
            <ItemForm onSave={handleAdd} onClose={() => setAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', ...Object.keys(TYPE_LABELS)].map(t => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {t === 'all' ? 'All' : TYPE_LABELS[t]} {t !== 'all' && `(${items.filter(i => i.type === t).length})`}
          </button>
        ))}
      </div>

      {/* Items */}
      {loading ? (
        <div className="text-muted-foreground text-center py-12">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 border rounded-xl">
          <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium mb-1">{filter === 'all' ? 'Your knowledge base is empty' : `No ${TYPE_LABELS[filter]?.toLowerCase()} items yet`}</p>
          <p className="text-sm text-muted-foreground mb-4">
            Add at least 3 items — projects, achievements, or context notes — to enable smart resume generation.
          </p>
          <Button onClick={() => setAddOpen(true)}><Plus className="w-4 h-4 mr-2" />Add your first item</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map(item => (
            <div key={item.id} className="border rounded-xl p-4 hover:border-primary/30 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[item.type]}`}>
                      {TYPE_LABELS[item.type]}
                    </span>
                    {item.attachment_url && (
                      <a href={item.attachment_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                        Link
                      </a>
                    )}
                  </div>
                  <h3 className="font-medium">{item.title}</h3>
                  {item.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Dialog open={editItem?.id === item.id} onOpenChange={open => !open && setEditItem(null)}>
                    <Button size="sm" variant="ghost" onClick={() => setEditItem(item)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Edit Item</DialogTitle></DialogHeader>
                      <ItemForm initial={item} onSave={handleEdit} onClose={() => setEditItem(null)} />
                    </DialogContent>
                  </Dialog>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(item.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
