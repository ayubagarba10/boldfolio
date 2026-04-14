CREATE TABLE public.job_targets (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id              UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_title            TEXT        NOT NULL DEFAULT '',
  company_name         TEXT        NOT NULL DEFAULT '',
  job_url              TEXT,
  job_description_text TEXT        NOT NULL,
  parsed_requirements  JSONB,  -- { required_skills[], nice_to_have[], responsibilities[], keywords[] }
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_job_targets_user_id ON public.job_targets(user_id);
