import type { UserProfile, CV, KnowledgeBaseItem } from '@/types/database'

interface PersonalStatementInput {
  profile: UserProfile
  cv: CV | null
  kbItems: Pick<KnowledgeBaseItem, 'id' | 'title' | 'description' | 'type'>[]
  jobTitle: string
  companyName: string
  jobRequirements: {
    required_skills?: string[]
    responsibilities?: string[]
    keywords?: string[]
  }
  jobDescriptionText: string
  gapAnalysis: Record<string, unknown>
  clarifyingAnswers: { key: string; question: string; answer: string }[]
}

export function buildPersonalStatementPrompt(input: PersonalStatementInput): string {
  const { profile, cv, kbItems, jobTitle, companyName, jobRequirements, jobDescriptionText, gapAnalysis, clarifyingAnswers } = input
  const parsedCv = cv?.parsed_content as Record<string, unknown> | null

  return `You are an expert career writer. Write a compelling personal statement for this candidate applying to "${jobTitle}" at "${companyName}".

## CORE RULES
1. A personal statement tells the candidate's story — who they are, what drives them, and why this role fits.
2. Every claim must be anchored to specific experiences, projects, or achievements from the CV or knowledge base.
3. Write in first person, authentic and direct.
4. Total length: 400–500 words across 4 sections (hook, narrative, fit, closing).
5. Do not fabricate or invent anything not present in the candidate's background.

## CANDIDATE PROFILE
Name: ${profile.name}
Career Objective: ${profile.career_objective ?? 'Not specified'}
Strengths: ${profile.strengths?.join(', ') ?? 'None'}
Personality: ${profile.personality_type ?? 'Unknown'}
Fears/Weaknesses (use to show self-awareness, not as negatives): ${profile.fears?.join(', ') ?? 'None'}

## CV SUMMARY
${parsedCv ? JSON.stringify(parsedCv, null, 2).slice(0, 3000) : 'No CV uploaded'}

## KNOWLEDGE BASE
${kbItems.map((i, idx) => `[KB-${idx + 1}] ${i.type} | ${i.title}: ${i.description}`).join('\n')}

## TARGET ROLE
Job Title: ${jobTitle}
Company: ${companyName}
Required Skills: ${jobRequirements.required_skills?.join(', ') ?? 'Unknown'}
Key Responsibilities: ${jobRequirements.responsibilities?.slice(0, 5).join(' | ') ?? 'Unknown'}

Job Description:
${jobDescriptionText.slice(0, 2000)}

## CANDIDATE'S STRENGTHS FOR THIS ROLE
${JSON.stringify(gapAnalysis?.strengths_for_this_role ?? [], null, 2).slice(0, 500)}

## CLARIFYING ANSWERS
${clarifyingAnswers.length > 0
    ? clarifyingAnswers.map(a => `Q: ${a.question}\nA: ${a.answer}`).join('\n\n')
    : 'No additional context provided'}

## OUTPUT
Return JSON only:
{
  "document_title": "Personal Statement – ${jobTitle}",
  "personal_statement_content": {
    "hook": "Opening paragraph — a strong, personal opening that captures who this person is and what drives them",
    "narrative": "The journey paragraph — key experiences and turning points that led to this career path",
    "fit": "The fit paragraph — why this specific role and company resonates, with concrete examples of alignment",
    "closing": "Closing paragraph — forward-looking statement of what they will bring and their commitment"
  },
  "section_confidence_scores": {
    "hook": 0,
    "narrative": 0,
    "fit": 0,
    "closing": 0
  },
  "kb_items_used": ["list of KB item titles referenced"]
}`
}
