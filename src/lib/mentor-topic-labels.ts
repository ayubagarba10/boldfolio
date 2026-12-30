import type { MentorTopic } from '@/types/database'

/**
 * Human-readable labels for mentor topics. These are the same labels the AI Mentor
 * page shows on its topic picker (kept in sync by hand: that page defines its own list).
 */
export const MENTOR_TOPIC_LABELS: Record<MentorTopic, string> = {
  general_advice: 'General Advice',
  weakness_reframing: 'Reframe a Weakness',
  gap_analysis: 'Honest Gap Analysis',
  confidence_coaching: 'Confidence Coaching',
  interview_prep: 'Interview Prep',
}
