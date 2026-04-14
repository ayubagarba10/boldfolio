# Next Session Briefing — 2026-03-23
> Paste the block below at the top of your next Claude session.

---

--- NEXT SESSION BRIEFING (copy this into your next session) ---

PROJECT: BoldFolio
WHAT IT DOES: An AI-powered resume builder and career coaching platform that
generates tailored resumes from the user's CV, knowledge base, and job targets,
with an honest gap analysis and an AI mentor for career coaching.

STACK: Next.js 16 + TypeScript + Tailwind CSS + shadcn/ui + Supabase
(auth/DB/storage/pgvector) + Anthropic Claude (default LLM, switchable to
GPT-4/Gemini/Perplexity) + react-markdown + remark-gfm

WHAT WAS WORKED ON THIS SESSION:
- Fixed resume generation pipeline: LLM JSON responses wrapped in markdown
  code blocks were crashing JSON.parse() — fixed with an extractJSON() utility
- Fixed CV never being passed to generation: frontend was calling POST-only
  endpoint via GET; created proper GET /api/cv endpoint
- Added GET /api/resume/validate prerequisites check (CV, job target, profile,
  LLM key) with a pre-generation checklist UI
- Rewrote resume/[id]/page.tsx: checklist → user clicks Generate (not auto-fire)
- Better error messages throughout the generate route
- Added supabase migration 012_add_status_fields.sql (parsing_status,
  embedding_status, generation_status on cvs, job_targets, kb_items,
  generated_resumes)
- Fixed AI mentor markdown rendering: installed react-markdown + remark-gfm,
  created MarkdownMessage component, applied to all AI message bubbles

WHAT IS STILL PENDING OR BROKEN:
- The migration 012_add_status_fields.sql must be run manually in the Supabase
  dashboard SQL editor if not already done
- parsing_status / generation_status fields are added to the schema but not
  yet actively written to during upload/generation (they default to 'completed')
- Recruiter simulation view formatting (raw markdown) — not yet fixed
- Resume generation page: max_tokens is 5000 for resume + 3000 for gap
  analysis — very long job descriptions may hit limits
- No retry logic for failed LLM calls yet

IMPORTANT CONTEXT:
- The project is at c:\Users\ayuba\OneDrive\Documents\AG PROJECT\2_Boldfolio\boldfolio\
- All API keys are set in .env.local (Anthropic, OpenAI, Supabase, Google, Perplexity)
- Embeddings always use OpenAI text-embedding-3-small regardless of chat LLM
- react-markdown and remark-gfm are now installed (added this session)
- AGENTS.md references a Next.js 16 docs note — this version has breaking changes
  from Next.js 14/15; read node_modules/next/dist/docs/ before writing new routes
- Authentication uses Supabase Auth + middleware proxy (src/proxy.ts)
- RLS policies are active in Supabase — all queries must be user-scoped

SERIES TRACKER:
  Project name: BoldFolio
  Part number:  Part 3
  Last post summary: Fixed a resume generation crash caused by the AI wrapping
  JSON in markdown code blocks, and made the AI mentor's advice actually readable
  by adding proper markdown rendering to the chat.

--- END OF BRIEFING ---
