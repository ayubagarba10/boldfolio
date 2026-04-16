-- Store the full job context at session creation so every follow-up message can re-inject it
ALTER TABLE mentor_conversations
  ADD COLUMN IF NOT EXISTS job_context_snapshot JSONB;
