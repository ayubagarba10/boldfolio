import type { UserProfile, CV, KnowledgeBaseItem } from '@/types/database'

interface CoverLetterInput {
  profile: UserProfile
  cv: CV | null
  kbItems: Pick<KnowledgeBaseItem, 'id' | 'title' | 'description' | 'type'>[]
  jobTitle: string
  companyName: string
  jobRequirements: {
    required_skills?: string[]
    nice_to_have?: string[]
    responsibilities?: string[]
    keywords?: string[]
  }
  jobDescriptionText: string
  gapAnalysis: Record<string, unknown>
  clarifyingAnswers: { key: string; question: string; answer: string }[]
}

export function buildCoverLetterPrompt(input: CoverLetterInput): string {
  const { profile, cv, kbItems, jobTitle, companyName, jobRequirements, jobDescriptionText, gapAnalysis, clarifyingAnswers } = input
  const parsedCv = cv?.parsed_content as Record<string, unknown> | null

  return `You are an expert career writer. Write a compelling, personalised cover letter for this candidate applying to "${jobTitle}" at "${companyName}".

## CORE RULES
1. Every claim must be anchored to a specific project, achievement, or experience from the knowledge base or CV.
2. The letter must feel personal and authentic — not a generic template.
3. Reference the specific company name and job title naturally.
4. Keep the total length to 3–4 short paragraphs (300–400 words).
5. Do not fabricate or invent experiences not present in the CV or knowledge base.

## CANDIDATE PROFILE
Name: ${profile.name}
Career Objective: ${profile.career_objective ?? 'Not specified'}
Strengths: ${profile.strengths?.join(', ') ?? 'None'}
Communication Style: ${profile.communication_style ?? 'Professional'}

## CV SUMMARY
${parsedCv ? JSON.stringify(parsedCv, null, 2).slice(0, 3000) : 'No CV uploaded'}

## KNOWLEDGE BASE (use these for specific examples)
${kbItems.map((i, idx) => `[KB-${idx + 1}] ${i.type} | ${i.title}: ${i.description}`).join('\n')}

## TARGET ROLE
Job Title: ${jobTitle}
Company: ${companyName}
Required Skills: ${jobRequirements.required_skills?.join(', ') ?? 'Unknown'}
Key Responsibilities: ${jobRequirements.responsibilities?.slice(0, 5).join(' | ') ?? 'Unknown'}

Job Description:
${jobDescriptionText.slice(0, 2000)}

## GAP ANALYSIS FINDINGS
${JSON.stringify(gapAnalysis?.strengths_for_this_role ?? [], null, 2).slice(0, 500)}

## CLARIFYING ANSWERS
${clarifyingAnswers.length > 0
    ? clarifyingAnswers.map(a => `Q: ${a.question}\nA: ${a.answer}`).join('\n\n')
    : 'No additional context provided'}

## OUTPUT
Return JSON only:
{
  "document_title": "Cover Letter – ${jobTitle} at ${companyName}",
  "cover_letter_content": {
    "opening": "First paragraph — hook that connects the candidate's background to this specific role",
    "body_paragraphs": [
      "Second paragraph — most relevant experience/achievement with specific example",
      "Third paragraph — alignment with company mission + another concrete example from KB"
    ],
    "closing": "Final paragraph — call to action, enthusiasm, sign-off"
  },
  "section_confidence_scores": {
    "opening": 0,
    "body": 0,
    "closing": 0
  },
  "kb_items_used": ["list of KB item titles referenced"]
}`
}
