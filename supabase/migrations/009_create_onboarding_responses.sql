CREATE TABLE public.onboarding_responses (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_key   TEXT        NOT NULL,
  question_text  TEXT        NOT NULL,
  response_text  TEXT        NOT NULL,
  answered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, question_key)
);

CREATE INDEX idx_onboarding_user_id ON public.onboarding_responses(user_id);
