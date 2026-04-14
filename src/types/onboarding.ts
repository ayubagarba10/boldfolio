export interface OnboardingQuestion {
  key: string
  text: string
  type: 'textarea' | 'text' | 'choice' | 'tags'
  placeholder?: string
  options?: { value: string; label: string; description?: string }[]
  hint?: string
}

export const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
  {
    key: 'career_story',
    text: 'Tell me your career story in a few sentences.',
    type: 'textarea',
    placeholder: 'How did you get to where you are? What have you been doing?',
    hint: 'Be honest — this helps the AI understand your background.',
  },
  {
    key: 'biggest_achievement',
    text: "What's a professional achievement you're most proud of?",
    type: 'textarea',
    placeholder: 'Describe a project, result, or moment you built something real.',
    hint: 'Specific examples > vague claims. Numbers are even better.',
  },
  {
    key: 'strengths',
    text: 'What are 3 strengths you bring to any role?',
    type: 'textarea',
    placeholder: 'e.g. I learn fast, I build things end-to-end, I communicate well under pressure...',
  },
  {
    key: 'weaknesses',
    text: "What's a genuine area you're working to improve?",
    type: 'textarea',
    placeholder: 'Be honest — this is private. The AI uses this to help you reframe, not expose you.',
    hint: 'This data is private and never shared. It helps your AI mentor coach you honestly.',
  },
  {
    key: 'fears',
    text: 'What worries you most about your next job search?',
    type: 'textarea',
    placeholder: 'e.g. Not having a degree, gaps in employment, being asked technical questions...',
    hint: 'Your fears are private. Naming them is the first step to addressing them.',
  },
  {
    key: 'career_objective',
    text: 'What kind of role or impact are you aiming for next?',
    type: 'textarea',
    placeholder: 'e.g. Junior software engineer at a startup, full-stack role where I can own features...',
  },
  {
    key: 'work_style',
    text: 'How do you prefer to work?',
    type: 'textarea',
    placeholder: 'e.g. Independently on hard problems, collaborating in small teams, with clear structure...',
  },
  {
    key: 'proudest_moment',
    text: 'Describe a time you solved a hard problem — at work, a project, or in life.',
    type: 'textarea',
    placeholder: 'What was the problem? What did you do? What happened?',
    hint: 'This becomes a story the AI can use when building your resume and interview prep.',
  },
  {
    key: 'failure_lesson',
    text: "Tell me about a time something didn't go to plan and what you learned.",
    type: 'textarea',
    placeholder: 'No one has a perfect track record. What did you learn from it?',
  },
  {
    key: 'personality_type',
    text: 'Do you know your personality type? (optional)',
    type: 'choice',
    hint: 'This helps the mentor adapt its communication style to you.',
    options: [
      { value: 'skip', label: "I'd rather skip this" },
      { value: 'INTJ', label: 'INTJ', description: 'Strategic, analytical, independent' },
      { value: 'INTP', label: 'INTP', description: 'Logical, curious, innovative' },
      { value: 'ENTJ', label: 'ENTJ', description: 'Bold, imaginative, strong-willed' },
      { value: 'ENTP', label: 'ENTP', description: 'Smart, curious, great at debate' },
      { value: 'INFJ', label: 'INFJ', description: 'Insightful, principled, idealistic' },
      { value: 'INFP', label: 'INFP', description: 'Poetic, creative, open-minded' },
      { value: 'ENFJ', label: 'ENFJ', description: 'Charismatic, empathetic, natural leader' },
      { value: 'ENFP', label: 'ENFP', description: 'Enthusiastic, creative, free spirit' },
      { value: 'ISTJ', label: 'ISTJ', description: 'Responsible, organized, reliable' },
      { value: 'ISFJ', label: 'ISFJ', description: 'Supportive, reliable, patient' },
      { value: 'ESTJ', label: 'ESTJ', description: 'Organized, loyal, traditional' },
      { value: 'ESFJ', label: 'ESFJ', description: 'Caring, social, popular' },
      { value: 'ISTP', label: 'ISTP', description: 'Bold, practical, experimental' },
      { value: 'ISFP', label: 'ISFP', description: 'Flexible, charming, artistic' },
      { value: 'ESTP', label: 'ESTP', description: 'Energetic, perceptive, direct' },
      { value: 'ESFP', label: 'ESFP', description: 'Spontaneous, energetic, enthusiastic' },
    ],
  },
  {
    key: 'communication_style',
    text: 'How do you prefer to receive feedback and advice?',
    type: 'choice',
    hint: 'The AI mentor adapts its tone to match your preference.',
    options: [
      { value: 'direct', label: 'Direct', description: 'Tell me the truth, no sugar-coating' },
      { value: 'analytical', label: 'Analytical', description: 'Give me data, reasoning, options' },
      { value: 'empathetic', label: 'Empathetic', description: 'Acknowledge the challenge, then advise' },
      { value: 'big_picture', label: 'Big Picture', description: 'Show me the vision, then the steps' },
    ],
  },
  {
    key: 'differentiator',
    text: "What makes you different from other candidates in your field?",
    type: 'textarea',
    placeholder: 'Even one honest, specific thing. Something they might not say.',
    hint: 'This is where your resume will stand out. Be specific, not generic.',
  },
]
