-- Enable RLS on all tables
ALTER TABLE public.user_profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cvs                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_base_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_targets            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_resumes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gap_analyses           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_conversations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_responses   ENABLE ROW LEVEL SECURITY;

-- user_profiles: full access to own row only
CREATE POLICY "user_profiles_select_own" ON public.user_profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "user_profiles_update_own" ON public.user_profiles
  FOR UPDATE USING (id = auth.uid());

-- cvs
CREATE POLICY "cvs_all_own" ON public.cvs
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- knowledge_base_items
CREATE POLICY "kb_all_own" ON public.knowledge_base_items
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- job_targets
CREATE POLICY "job_targets_all_own" ON public.job_targets
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- generated_resumes
CREATE POLICY "gen_resumes_all_own" ON public.generated_resumes
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- gap_analyses (accessed through generated_resume ownership)
CREATE POLICY "gap_analyses_all_own" ON public.gap_analyses
  USING (
    generated_resume_id IN (
      SELECT id FROM public.generated_resumes WHERE user_id = auth.uid()
    )
  );

-- mentor_conversations
CREATE POLICY "mentor_conv_all_own" ON public.mentor_conversations
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- onboarding_responses
CREATE POLICY "onboarding_all_own" ON public.onboarding_responses
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Storage bucket policies (run separately or in Supabase dashboard)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('cv-uploads', 'cv-uploads', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('kb-attachments', 'kb-attachments', false);
