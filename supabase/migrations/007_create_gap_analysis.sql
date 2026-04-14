CREATE TABLE public.gap_analyses (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_resume_id   UUID        NOT NULL UNIQUE REFERENCES public.generated_resumes(id) ON DELETE CASCADE,
  identified_gaps       JSONB       NOT NULL DEFAULT '[]',
  reframing_suggestions JSONB       DEFAULT '[]',
  actionable_advice     JSONB       DEFAULT '[]',
  clarifying_questions  JSONB       DEFAULT '[]',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
