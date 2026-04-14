CREATE TYPE mentor_topic AS ENUM (
  'weakness_reframing',
  'gap_analysis',
  'confidence_coaching',
  'interview_prep',
  'general_advice'
);

CREATE TABLE public.mentor_conversations (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic             mentor_topic  NOT NULL DEFAULT 'general_advice',
  title             TEXT,
  messages          JSONB         NOT NULL DEFAULT '[]',
  related_resume_id UUID          REFERENCES public.generated_resumes(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mentor_conv_user_id ON public.mentor_conversations(user_id);
