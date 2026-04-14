CREATE TABLE public.generated_resumes (
  id                        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cv_id                     UUID        REFERENCES public.cvs(id) ON DELETE SET NULL,
  job_target_id             UUID        NOT NULL REFERENCES public.job_targets(id) ON DELETE CASCADE,
  llm_used                  TEXT        NOT NULL,
  resume_content            JSONB       NOT NULL DEFAULT '{}',
  explanation_of_choices    JSONB,
  section_confidence_scores JSONB,  -- { summary: 85, experience: 72, skills: 91 }
  honesty_check_flags       JSONB,  -- [{ claim, flag: "legitimate|stretch|fabrication", note }]
  overall_confidence_score  REAL,
  kb_items_used             UUID[]      DEFAULT '{}',
  generated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gen_resumes_user_id    ON public.generated_resumes(user_id);
CREATE INDEX idx_gen_resumes_job_target ON public.generated_resumes(job_target_id);
