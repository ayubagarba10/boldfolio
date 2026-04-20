'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Upload, BookOpen, Target, FileText, MessageSquare, X } from 'lucide-react'

const TOUR_SEEN_KEY = 'boldfolio_tour_seen'

const steps = [
  {
    icon: Upload,
    title: 'Upload your CV',
    description: 'Start by uploading your existing CV or resume. BoldFolio parses your experience, education, and skills automatically — you never have to re-enter what you\'ve already written.',
  },
  {
    icon: BookOpen,
    title: 'Build your Knowledge Base',
    description: 'Add your projects, achievements, and skills with context. This gives the AI real evidence to draw from — no more generic bullet points that could apply to anyone.',
  },
  {
    icon: Target,
    title: 'Add a job target',
    description: 'Paste in a job description. BoldFolio parses the required skills, responsibilities, and keywords so the gap analysis knows exactly what the employer is looking for.',
  },
  {
    icon: FileText,
    title: 'Generate tailored documents',
    description: 'Choose between a tailored resume, cover letter, or personal statement. The AI runs a gap analysis first, then crafts your document using only real experiences from your profile.',
  },
  {
    icon: MessageSquare,
    title: 'Get AI coaching',
    description: 'The Mentor page gives you personalised interview prep, weakness reframing, and confidence-building coaching — all adapted to your background and the specific role you\'re targeting.',
  },
]

interface DemoTourProps {
  open: boolean
  onClose: () => void
}

export function DemoTour({ open, onClose }: DemoTourProps) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!open) setStep(0)
  }, [open])

  if (!open) return null

  const current = steps[step]
  const Icon = current.icon

  const handleClose = () => {
    localStorage.setItem(TOUR_SEEN_KEY, '1')
    onClose()
  }

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1)
    } else {
      handleClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-background rounded-2xl border shadow-xl w-full max-w-md p-8 relative">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Close tour"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
            <Icon className="w-8 h-8 text-primary" />
          </div>

          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            Step {step + 1} of {steps.length}
          </p>
          <h2 className="text-2xl font-bold mb-4">{current.title}</h2>
          <p className="text-muted-foreground leading-relaxed">{current.description}</p>
        </div>

        <div className="flex items-center justify-center gap-2 mt-8 mb-6">
          {steps.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={`w-2 h-2 rounded-full transition-all ${i === step ? 'bg-primary w-4' : 'bg-muted-foreground/30'}`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>

        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="outline" className="flex-1" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          <Button className="flex-1" onClick={handleNext}>
            {step < steps.length - 1 ? 'Next' : 'Get started'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export { TOUR_SEEN_KEY }
