CREATE TYPE kb_item_type AS ENUM ('project', 'achievement', 'context_note', 'file', 'link');

CREATE TABLE public.knowledge_base_items (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type             kb_item_type NOT NULL,
  title            TEXT         NOT NULL,
  description      TEXT         NOT NULL DEFAULT '',
  attachment_url   TEXT,
  embedding_vector VECTOR(1536),
  metadata         JSONB        DEFAULT '{}',
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_kb_user_id ON public.knowledge_base_items(user_id);

-- IVFFlat index for fast cosine similarity search
-- Note: run VACUUM ANALYZE after loading data to make index effective
CREATE INDEX idx_kb_embedding ON public.knowledge_base_items
  USING ivfflat (embedding_vector vector_cosine_ops)
  WITH (lists = 100);
