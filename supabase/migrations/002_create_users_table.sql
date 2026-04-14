-- Extends Supabase auth.users with app-specific profile data
CREATE TABLE public.user_profiles (
  id                    UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name                  TEXT        NOT NULL DEFAULT '',
  personality_type      TEXT,
  career_objective      TEXT,
  strengths             TEXT[]      DEFAULT '{}',
  weaknesses            TEXT[]      DEFAULT '{}',
  fears                 TEXT[]      DEFAULT '{}',
  communication_style   TEXT,
  preferred_llm         TEXT        NOT NULL DEFAULT 'claude',
  user_api_keys         JSONB       DEFAULT '{}',
  onboarding_completed  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
