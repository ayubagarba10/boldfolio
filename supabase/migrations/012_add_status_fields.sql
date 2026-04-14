-- Migration 012: Add status tracking fields to support robust resume generation pipeline
-- All new columns default to 'completed' so existing rows are not broken.

-- CV parsing status
ALTER TABLE cvs ADD COLUMN IF NOT EXISTS parsing_status TEXT NOT NULL DEFAULT 'completed';
ALTER TABLE cvs ADD COLUMN IF NOT EXISTS parsing_error TEXT;

-- Job target parsing status
ALTER TABLE job_targets ADD COLUMN IF NOT EXISTS parsing_status TEXT NOT NULL DEFAULT 'completed';
ALTER TABLE job_targets ADD COLUMN IF NOT EXISTS parsing_error TEXT;

-- Knowledge base embedding status
ALTER TABLE knowledge_base_items ADD COLUMN IF NOT EXISTS embedding_status TEXT NOT NULL DEFAULT 'completed';

-- Generated resume generation status and retry tracking
ALTER TABLE generated_resumes ADD COLUMN IF NOT EXISTS generation_status TEXT NOT NULL DEFAULT 'completed';
ALTER TABLE generated_resumes ADD COLUMN IF NOT EXISTS failure_reason TEXT;
ALTER TABLE generated_resumes ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0;
