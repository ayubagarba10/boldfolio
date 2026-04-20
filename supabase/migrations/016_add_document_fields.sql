ALTER TABLE public.generated_resumes
  ADD COLUMN IF NOT EXISTS document_type TEXT NOT NULL DEFAULT 'resume',
  ADD COLUMN IF NOT EXISTS document_title TEXT;
