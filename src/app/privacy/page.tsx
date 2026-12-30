import Link from 'next/link'
import type { Metadata } from 'next'
import { Logo } from '@/components/ink/logo'

export const metadata: Metadata = {
  title: 'Privacy Policy — BoldFolio',
}

const CONTACT_EMAIL = 'ayubagarba.usa@gmail.com'

const sections: { title: string; paragraphs?: string[]; items?: string[] }[] = [
  {
    title: 'What BoldFolio stores',
    items: [
      'Your name and email address. If you sign in with Google, we receive your name, email address and profile picture.',
      'Your onboarding answers, such as career objective, strengths, weaknesses, concerns and communication style.',
      'CVs you upload, including the file and the text read from it.',
      'Knowledge base entries and attachments, job targets, generated resumes, gap analyses and mentor conversations.',
      'Any AI provider API key you choose to add in LLM Settings.',
    ],
  },
  {
    title: 'How it is used',
    paragraphs: [
      'Your data is used to run BoldFolio for you: to read your CV, compare it with jobs, write resumes and answer you in the mentor chat. We do not sell it or use it for advertising.',
      'Google account information is used only to create your account and sign you in. BoldFolio does not access your Gmail, Drive, contacts or calendar.',
    ],
  },
  {
    title: 'Services that process your data',
    items: [
      'Supabase provides sign-in, the database and file storage.',
      'Vercel hosts the website.',
      'The AI provider selected in LLM Settings (Anthropic by default, or OpenAI, Google or Perplexity) receives the content needed to answer each request.',
      'OpenAI also receives text from your knowledge base and job descriptions so BoldFolio can match them, whichever provider you select.',
    ],
  },
  {
    title: 'Cookies',
    paragraphs: [
      'BoldFolio uses cookies to keep you signed in. It does not use advertising or analytics cookies.',
    ],
  },
  {
    title: 'Deleting your data',
    paragraphs: [
      `To have your account and its data deleted, or to ask what is stored about you, email ${CONTACT_EMAIL}.`,
    ],
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen px-6 py-12">
      <main className="max-w-2xl mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 mb-8">
          <Logo />
        </Link>
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mt-1">Last updated December 29, 2026</p>

        {sections.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="text-lg font-semibold mb-3">{section.title}</h2>
            {section.paragraphs?.map((p) => (
              <p key={p} className="text-muted-foreground mb-3">{p}</p>
            ))}
            {section.items && (
              <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>
    </div>
  )
}
