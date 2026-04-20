'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, Zap, Shield, TrendingUp, MessageSquare, FileText, Play } from 'lucide-react'
import { DemoTour, TOUR_SEEN_KEY } from '@/components/landing/DemoTour'

const features = [
  { icon: FileText, title: 'Tailored Resumes', description: 'AI analyzes the gap between your experience and the job, then builds a resume that speaks directly to what they want.' },
  { icon: Shield, title: 'Honesty Check', description: 'Every claim is anchored to a real project or achievement. We distinguish legitimate reframing from fabrication.' },
  { icon: TrendingUp, title: 'Gap Analysis', description: "See exactly what's missing, what can be reframed, and what to say when they ask about your background." },
  { icon: MessageSquare, title: 'AI Mentor', description: 'Coaching that adapts to your personality — weakness reframing, interview prep, confidence building.' },
  { icon: Zap, title: 'ATS Optimized', description: 'Resumes engineered to pass automated screening systems while still sounding human to the recruiter.' },
  { icon: CheckCircle, title: 'Multiple LLMs', description: 'Use Claude, GPT-4, Gemini, or Perplexity. Switch anytime. Bring your own API key.' },
]

export default function LandingPage() {
  const [tourOpen, setTourOpen] = useState(false)

  useEffect(() => {
    if (!localStorage.getItem(TOUR_SEEN_KEY)) {
      setTourOpen(true)
    }
  }, [])

  return (
    <div className="flex flex-col min-h-screen">
      <DemoTour open={tourOpen} onClose={() => setTourOpen(false)} />

      <nav className="border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
            <span className="text-primary-foreground text-xs font-bold">B</span>
          </div>
          <span className="font-bold text-lg">BoldFolio</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
          <Link href="/signup"><Button size="sm">Get started free</Button></Link>
        </div>
      </nav>

      <section className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center max-w-4xl mx-auto w-full">
        <Badge variant="secondary" className="mb-6">AI-Powered Career Coaching</Badge>
        <h1 className="text-5xl font-bold leading-tight mb-6 tracking-tight">
          Your skills deserve<br /><span className="text-primary">the right words.</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mb-10">
          Two candidates. Same skills. Different outcomes. The difference is presentation.
          BoldFolio gives you mentor-level guidance — gap analysis, honest coaching, and
          tailored resumes — without the expensive career coach.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/signup"><Button size="lg" className="text-base px-8">Start building your resume</Button></Link>
          <Button
            size="lg"
            variant="outline"
            className="text-base px-8 gap-2"
            onClick={() => setTourOpen(true)}
          >
            <Play className="w-4 h-4" />
            See how it works
          </Button>
        </div>
        <p className="text-sm text-muted-foreground mt-6">Free to start. No credit card required.</p>
      </section>

      <section className="bg-muted/30 py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything a career coach would do — at scale</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Built for self-taught developers, career changers, and anyone whose capability outpaces their credentials.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f) => (
              <div key={f.title} className="bg-background rounded-xl p-6 border">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <blockquote className="text-xl italic text-muted-foreground mb-8">
            &ldquo;You have learned so much. Most of what you do, many software engineers I know
            can&apos;t do. But you have to know how to present it.&rdquo;
          </blockquote>
          <p className="text-sm text-muted-foreground mb-12">— Advice that inspired BoldFolio</p>
          <h2 className="text-3xl font-bold mb-6">Ready to present your best self?</h2>
          <Link href="/signup"><Button size="lg" className="text-base px-10">Get started — it&apos;s free</Button></Link>
        </div>
      </section>

      <footer className="border-t px-6 py-8 text-center text-sm text-muted-foreground">
        <p>BoldFolio &copy; {new Date().getFullYear()} — AI-powered resume builder and career coach</p>
      </footer>
    </div>
  )
}
