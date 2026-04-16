-- Add job_target_id to mentor_conversations so coaching sessions can be scoped to a specific job
ALTER TABLE mentor_conversations
  ADD COLUMN IF NOT EXISTS job_target_id UUID REFERENCES job_targets(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_mentor_conversations_job_target_id
  ON mentor_conversations(job_target_id);
