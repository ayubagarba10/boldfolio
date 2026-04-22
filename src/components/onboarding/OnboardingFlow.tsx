'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { ONBOARDING_QUESTIONS } from '@/types/onboarding'
import { ChevronRight, ChevronLeft, Info, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function OnboardingFlow() {
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const question = ONBOARDING_QUESTIONS[step]
  const total = ONBOARDING_QUESTIONS.length
  const progress = Math.round(((step) / total) * 100)
  const currentAnswer = answers[question.key] ?? ''
  const canProceed = currentAnswer.trim().length > 0

  function handleAnswer(value: string) {
    setAnswers(prev => ({ ...prev, [question.key]: value }))
  }

  function handleNext() {
    if (step < total - 1) {
      setStep(s => s + 1)
    } else {
      handleSubmit()
    }
  }

  function handleBack() {
    if (step > 0) setStep(s => s - 1)
  }

  async function handleSubmit() {
    setSubmitting(true)
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      if (!res.ok) throw new Error('Failed to save onboarding')
      toast.success("Great! Your profile is set up. Let's build something.")
      router.push('/dashboard')
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
            <span className="text-primary-foreground text-xs font-bold">B</span>
          </div>
          <span className="font-semibold">BoldFolio</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{step + 1} of {total}</span>
          <button
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-foreground transition-colors"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      <Progress value={progress} className="h-1 rounded-none" />

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-2xl mx-auto w-full">
        <div className="w-full space-y-6">
          {/* Step indicator */}
          <div className="flex gap-1.5">
            {ONBOARDING_QUESTIONS.map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  i <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          {/* Question */}
          <div>
            <h2 className="text-2xl font-bold leading-snug mb-2">{question.text}</h2>
            {question.hint && (
              <p className="text-sm text-muted-foreground flex items-start gap-1.5">
                <Info className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                {question.hint}
              </p>
            )}
          </div>

          {/* Input */}
          {question.type === 'textarea' || question.type === 'text' ? (
            <Textarea
              placeholder={question.placeholder}
              value={currentAnswer}
              onChange={(e) => handleAnswer(e.target.value)}
              rows={5}
              className="resize-none text-base"
              autoFocus
            />
          ) : question.type === 'choice' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {question.options?.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleAnswer(opt.value)}
                  className={`text-left p-4 rounded-lg border transition-all ${
                    currentAnswer === opt.value
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:border-primary/50 hover:bg-muted/50'
                  }`}
                >
                  <div className="font-medium">{opt.label}</div>
                  {opt.description && (
                    <div className="text-sm text-muted-foreground mt-0.5">{opt.description}</div>
                  )}
                </button>
              ))}
            </div>
          ) : null}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="ghost"
              onClick={handleBack}
              disabled={step === 0}
              className="gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </Button>

            <Button
              onClick={handleNext}
              disabled={!canProceed || submitting}
              className="gap-1"
            >
              {step === total - 1 ? (submitting ? 'Saving...' : 'Finish') : 'Next'}
              {step < total - 1 && <ChevronRight className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
