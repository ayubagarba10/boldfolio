import type { UserProfile } from '@/types/database'

interface CompletenessInput {
  profile: UserProfile
  hasCv: boolean
  kbItemCount: number
}

export function calculateProfileCompleteness(input: CompletenessInput): number {
  let score = 0

  // Onboarding complete = 40 points
  if (input.profile.onboarding_completed) score += 40

  // CV uploaded = 20 points
  if (input.hasCv) score += 20

  // Knowledge base ≥ 3 items = 20 points (partial credit: 5 per item up to 3)
  score += Math.min(20, input.kbItemCount * 7)

  // Profile fields filled = 20 points (4 points each)
  const profileFields = [
    input.profile.career_objective,
    input.profile.personality_type,
    input.profile.communication_style,
    input.profile.strengths?.length > 0,
    input.profile.fears?.length > 0,
  ]
  score += profileFields.filter(Boolean).length * 4

  return Math.min(100, Math.round(score))
}

export function getCompletenessLabel(score: number): string {
  if (score >= 90) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 50) return 'Fair'
  return 'Getting started'
}
