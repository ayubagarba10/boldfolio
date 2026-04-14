--- NEXT SESSION BRIEFING ---

PROJECT: BoldFolio
WHAT IT DOES: AI-powered resume builder and career coaching platform that helps self-taught and non-credentialed developers present their capabilities honestly and compellingly to employers.
STACK: Next.js 16 (App Router) · TypeScript · Tailwind v4 · shadcn/ui · Supabase (auth, PostgreSQL, pgvector, storage) · Anthropic Claude (default LLM) · OpenAI (embeddings) · GPT-4, Gemini, Perplexity (switchable)

---

WHAT WAS WORKED ON THIS SESSION:

- Diagnosed and fixed "Failed to fetch" error on login page
  - Root cause 1: trailing spaces in `.env.local` after env var values (SUPABASE_URL had a space, making the URL invalid)
  - Root cause 2: after removing trailing spaces and restoring paused Supabase project, Chrome had cached the DNS failure — fixed by clearing Chrome DNS cache at chrome://net-internals/#dns + flushing socket pools
- Initialized git and made first commit (103 files) on branch `master`
- Created private GitHub repo: https://github.com/ayubagarba10/boldfolio
- Created Vercel project linked to GitHub repo
- Added all 9 environment variables to Vercel (Supabase, Anthropic, OpenAI, Google, Perplexity, embedding config)
- Triggered first Vercel deployment — status: READY
- Production URL: https://boldfolio-hdbdfwl43-ayubagarbausa-gmailcoms-projects.vercel.app

---

WHAT IS STILL PENDING OR BROKEN:

- `NEXT_PUBLIC_APP_URL` on Vercel is still set to `http://localhost:3000` — needs to be updated to the production Vercel URL (or a custom domain) for any features that use the app URL
- Custom domain not yet set up on Vercel (current URL is auto-generated and long)
- Supabase Auth redirect URLs: need to add the Vercel production URL to Supabase → Authentication → URL Configuration → Redirect URLs, otherwise OAuth/email confirmation flows may break in production
- Migration `012_add_status_fields.sql` must still be manually applied in Supabase SQL editor if not yet done
- `parsing_status`, `embedding_status`, `generation_status` fields exist in schema but not actively written during pipeline execution (default to `'completed'`)
- Recruiter simulation view renders raw markdown (not yet fixed)
- No retry logic for failed LLM calls
- `max_tokens` limits can be exceeded on long job descriptions

---

IMPORTANT CONTEXT:

- Auth uses Supabase Auth (email/password via `supabase.auth.signInWithPassword`) — NOT custom JWT or sessions
- Supabase project: https://gbihsqzaiofvonqbotto.supabase.co — was paused, now restored and active
- GitHub: private repo at https://github.com/ayubagarba10/boldfolio (username: ayubagarba10)
- Vercel project ID: prj_G8yKR5hCqtZSMWWSalJZJmejhU1h
- .gitignore excludes `.env*` — API keys are never committed; Vercel has the env vars set via API
- This project uses Next.js 16 — breaking changes from 14/15. Read AGENTS.md before modifying framework-adjacent code
- No middleware.ts exists in the project (not yet added)
- Tailwind v4 — no tailwind.config.ts; config is in globals.css via CSS custom properties
- Every future `git push origin master` will trigger an automatic Vercel redeploy

---

SERIES TRACKER:
Project name: BoldFolio
Current part: Part 4
Last post summary: Session 4 covered debugging a persistent login failure (DNS cache + env var trailing spaces) and setting up the full GitHub + Vercel deployment pipeline from scratch.

--- END OF BRIEFING ---
