import type { UserProfile, CV, KnowledgeBaseItem } from '@/types/database'

interface ResumeGenerationInput {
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

export function buildResumeGenerationPrompt(input: ResumeGenerationInput): string {
  const { profile, cv, kbItems, jobTitle, companyName, jobRequirements, jobDescriptionText, gapAnalysis, clarifyingAnswers } = input
  const parsedCv = cv?.parsed_content as Record<string, unknown> | null

  return `You are an expert resume writer and career coach. Your job is to write the BEST possible honest resume for this candidate for this specific role.

## CORE RULES (non-negotiable)
1. Every claim in the resume MUST be anchored to a specific project, achievement, or experience from the candidate's knowledge base or CV. No generic unsubstantiated statements.
2. Distinguish REFRAMING (presenting a real thing positively) from FABRICATION (inventing something that doesn't exist). Only do the former.
3. ATS-optimize: Use exact keywords from the job description naturally throughout.
4. Every bullet point should ideally follow: Action verb + what you did + measurable result/impact
5. Be honest about gaps while maximizing what exists. Never inflate titles, dates, or credentials.

## CANDIDATE PROFILE
Name: ${profile.name}
Career Objective: ${profile.career_objective ?? 'Not specified'}
Strengths: ${profile.strengths?.join(', ') ?? 'None'}
Communication Style: ${profile.communication_style ?? 'Unknown'}

## CV DATA
${parsedCv ? JSON.stringify(parsedCv, null, 2).slice(0, 4000) : 'No CV uploaded'}

## KNOWLEDGE BASE (projects & achievements — USE THESE)
${kbItems.map((i, idx) => `[KB-${idx + 1}] ID:${i.id} | Type:${i.type} | ${i.title}: ${i.description}`).join('\n')}

## TARGET ROLE
Job Title: ${jobTitle}
Company: ${companyName}
Required Skills: ${jobRequirements.required_skills?.join(', ') ?? 'Unknown'}
Nice to Have: ${jobRequirements.nice_to_have?.join(', ') ?? 'Unknown'}
Key Keywords: ${jobRequirements.keywords?.join(', ') ?? 'Unknown'}
Key Responsibilities: ${jobRequirements.responsibilities?.slice(0, 8).join(' | ') ?? 'Unknown'}

Job Description:
${jobDescriptionText.slice(0, 3000)}

## GAP ANALYSIS FINDINGS
${JSON.stringify(gapAnalysis, null, 2).slice(0, 2000)}

## CLARIFYING ANSWERS FROM CANDIDATE
${clarifyingAnswers.length > 0
    ? clarifyingAnswers.map(a => `Q: ${a.question}\nA: ${a.answer}`).join('\n\n')
    : 'No additional context provided'}

## TASK
Write a complete, tailored, ATS-optimized resume for this candidate applying to "${jobTitle}" at "${companyName}".

Return JSON only:
{
  "resume_content": {
    "contact": { "name": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "" },
    "summary": "2-3 sentence professional summary tailored to this role",
    "experience": [
      {
        "title": "",
        "company": "",
        "location": "",
        "start_date": "",
        "end_date": "",
        "current": false,
        "bullets": ["Action verb + what + impact (with metrics where possible)"]
      }
    ],
    "projects": [
      {
        "name": "",
        "description": "1-2 sentence description focused on impact and tech used",
        "technologies": [],
        "url": "",
        "kb_item_id": "ID of the KB item this came from"
      }
    ],
    "skills": {
      "technical": [],
      "tools": [],
      "languages": []
    },
    "education": [
      { "degree": "", "institution": "", "graduation_date": "" }
    ]
  },
  "explanation_of_choices": {
    "summary": "Why this summary was written this way",
    "experience": "Key decisions in experience section",
    "projects": "Why these projects were highlighted",
    "skills": "Skill ordering rationale"
  },
  "section_confidence_scores": {
    "summary": 0,
    "experience": 0,
    "projects": 0,
    "skills": 0,
    "education": 0
  },
  "kb_items_used": ["list of KB item IDs referenced"],
  "ats_keywords_included": ["keywords from job description that were included"]
}`
}
