CREATE TABLE public.cvs (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  original_file_url TEXT        NOT NULL,
  file_name         TEXT        NOT NULL,
  file_type         TEXT        NOT NULL,  -- 'pdf' | 'docx'
  raw_text          TEXT,
  parsed_content    JSONB,                 -- { contact, summary, experience[], education[], skills[] }
  is_active         BOOLEAN     NOT NULL DEFAULT TRUE,
  uploaded_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cvs_user_id ON public.cvs(user_id);
