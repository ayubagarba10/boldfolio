import type { UserProfile, CV, KnowledgeBaseItem } from '@/types/database'

interface GapAnalysisInput {
  profile: UserProfile
  cv: CV | null
  kbItems: Pick<KnowledgeBaseItem, 'title' | 'description' | 'type'>[]
  jobRequirements: {
    required_skills?: string[]
    nice_to_have?: string[]
    responsibilities?: string[]
    keywords?: string[]
    experience_level?: string
  }
  jobDescriptionText: string
}

export function buildGapAnalysisPrompt(input: GapAnalysisInput): string {
  const { profile, cv, kbItems, jobRequirements, jobDescriptionText } = input

  const parsedCv = cv?.parsed_content as Record<string, unknown> | null
  const userSkills = [
    ...(parsedCv?.skills as { technical?: string[]; tools?: string[] } | null)?.technical ?? [],
    ...(parsedCv?.skills as { technical?: string[]; tools?: string[] } | null)?.tools ?? [],
  ]

  return `You are a senior career coach analyzing the gap between a candidate's profile and a target job.

## CANDIDATE PROFILE
Name: ${profile.name}
Career Objective: ${profile.career_objective ?? 'Not specified'}
Personality: ${profile.personality_type ?? 'Unknown'}
Communication Style: ${profile.communication_style ?? 'Unknown'}
Strengths: ${profile.strengths?.join(', ') ?? 'None listed'}
Self-identified weaknesses: ${profile.weaknesses?.join(', ') ?? 'None listed'} [PRIVATE — use to give honest advice, never include in resume]
Fears about job search: ${profile.fears?.join(', ') ?? 'None listed'} [PRIVATE — use to give honest advice, never include in resume]

## CURRENT CV SKILLS
${userSkills.length > 0 ? userSkills.join(', ') : 'Not available'}

## CV EXPERIENCE SUMMARY
${parsedCv?.experience ? JSON.stringify(parsedCv.experience, null, 2).slice(0, 2000) : 'No CV uploaded'}

## KNOWLEDGE BASE (projects and achievements)
${kbItems.map(i => `- [${i.type}] ${i.title}: ${i.description}`).join('\n') || 'Empty knowledge base'}

## TARGET JOB
Required Skills: ${jobRequirements.required_skills?.join(', ') ?? 'Unknown'}
Nice to Have: ${jobRequirements.nice_to_have?.join(', ') ?? 'Unknown'}
Experience Level: ${jobRequirements.experience_level ?? 'Unknown'}
Key Responsibilities: ${jobRequirements.responsibilities?.slice(0, 5).join(' | ') ?? 'Unknown'}

Job Description (excerpt):
${jobDescriptionText.slice(0, 3000)}

## TASK
Analyze the gap between the candidate's profile and the job requirements. Be honest — this helps the candidate prepare realistically.

Return JSON only with this structure:
{
  "identified_gaps": [
    {
      "area": "string",
      "severity": "critical|moderate|minor",
      "detail": "specific gap description",
      "can_be_reframed": true,
      "reframe_suggestion": "how to present this positively"
    }
  ],
  "strengths_for_this_role": ["what the candidate already has that applies"],
  "reframing_suggestions": [
    {
      "gap": "string",
      "honest_reframe": "string — reframe without fabricating",
      "anchor": "which KB item or skill supports this"
    }
  ],
  "actionable_advice": [
    {
      "area": "string",
      "advice": "specific, honest advice",
      "priority": 1
    }
  ],
  "clarifying_questions": [
    {
      "key": "unique_key",
      "question": "Question to ask candidate to fill a gap or clarify an assumption"
    }
  ],
  "overall_fit_assessment": "honest 2-3 sentence assessment of this candidate's fit"
}`
}
