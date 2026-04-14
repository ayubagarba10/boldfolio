ALTER TABLE generated_resumes
  ADD COLUMN IF NOT EXISTS page_length_mode TEXT NOT NULL DEFAULT 'AUTO';
