-- Semantic search function for knowledge base items
CREATE OR REPLACE FUNCTION search_knowledge_base(
  p_user_id       UUID,
  p_query_embedding VECTOR(1536),
  p_limit         INT DEFAULT 10
)
RETURNS TABLE (
  id          UUID,
  title       TEXT,
  description TEXT,
  type        kb_item_type,
  similarity  FLOAT
)
LANGUAGE sql
AS $$
  SELECT
    id,
    title,
    description,
    type,
    1 - (embedding_vector <=> p_query_embedding) AS similarity
  FROM public.knowledge_base_items
  WHERE
    user_id = p_user_id
    AND embedding_vector IS NOT NULL
  ORDER BY embedding_vector <=> p_query_embedding
  LIMIT p_limit;
$$;
