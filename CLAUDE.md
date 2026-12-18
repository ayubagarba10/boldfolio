# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Production build (runs type-check + compile)
npm run start    # Serve production build
```

There are no test or lint scripts configured. Use `npm run build` to catch TypeScript errors before committing.

## Commits & Deployment

- **Never add `Co-Authored-By:` trailers** to commit messages — Vercel's git protection checks all commit authors and blocks deployment for unrecognised emails.
- Git `user.email` must be the `ayubagarba10` GitHub noreply address (`131461719+ayubagarba10@users.noreply.github.com`). GitHub attributes commits to accounts by email, and Vercel only deploys commits whose author is on the Vercel team. The old email (`ayubagarba.usa@gmail.com`) belongs to a different GitHub account (`ayubagarba`), so those commits were blocked. The repo owner is `ayubagarba10`; `user.name` can stay `ayubagarba`.
- After pushing, Vercel auto-deploys from the `master` branch. If the webhook is blocked, redeploy via `POST https://api.vercel.com/v13/deployments` with the team ID `team_j48JRlCc49pkZNe6VEJccnDA`.

## Architecture

### Request lifecycle
1. Every request passes through `src/proxy.ts` (Next.js middleware). It enforces auth, redirects logged-in users away from `/login`/`/signup`, and forces incomplete-onboarding users to `/onboarding`.
2. App routes live under `src/app/(app)/` (protected) and `src/app/(auth)/` (login/signup). The `(app)` group layout wraps all pages with `Sidebar` + `BottomNav`.
3. API routes in `src/app/api/` use the server Supabase client (`src/lib/supabase/server.ts`). All handlers call `supabase.auth.getUser()` first and return 401 if unauthenticated.

### LLM abstraction
`src/lib/llm/index.ts` exports `getLLMProvider(preferredLLM, userApiKeys)` which returns a unified `LLMProvider` interface (`.complete()` / `.stream()`). Supported values: `claude` (default), `gpt4`, `gemini`, `perplexity`. The user's preferred provider and optional bring-your-own API keys are stored in `user_profiles.preferred_llm` and `user_profiles.user_api_keys`. Always retrieve the profile before calling the LLM.

### Embeddings
All embeddings use OpenAI `text-embedding-3-small` (1536 dims) regardless of which LLM provider is active — see `src/lib/embeddings/generate.ts`. Semantic KB search calls the Supabase RPC `search_knowledge_base()` via `src/lib/embeddings/search.ts`.

### Resume generation pipeline (`src/app/api/resume/generate/route.ts`)
Multi-step flow in a single POST handler:
1. Parallel fetch: user profile, active CV, job target, KB items
2. Semantic KB search against the job description
3. Gap analysis LLM call → JSON with gaps + clarifying questions
4. If no clarifying answers provided yet → return questions to the client
5. Resume generation LLM call → JSON with content + section confidence scores
6. `[STRETCH]` tag parsing for honesty review
7. Honesty check LLM call → per-bullet flags (`legitimate` / `stretch` / `fabrication`)
8. Save to `generated_resumes` + `gap_analyses` tables

LLM responses are always JSON. Use `src/lib/utils/json-extract.ts` to strip markdown fences before `JSON.parse()`.

### Database
Supabase Postgres with RLS on every table. Two clients:
- `createClient()` in `src/lib/supabase/server.ts` — standard user-scoped client (respects RLS)
- `createAdminClient()` — service-role client that bypasses RLS; use only for storage operations and admin tasks

Schema types live in `src/types/database.ts`. Convenience aliases (`CV`, `GeneratedResume`, etc.) are exported from the same file. Migrations are in `supabase/migrations/`.

### Key env vars
| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin client (server-only) |
| `ANTHROPIC_API_KEY` | Claude (default LLM) |
| `OPENAI_API_KEY` | Embeddings (always required) + GPT-4o |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini |
| `PERPLEXITY_API_KEY` | Perplexity |
| `NEXT_PUBLIC_APP_URL` | Absolute base URL for redirects |

### UI conventions
- Components use shadcn/ui primitives from `src/components/ui/`. Base UI is `@base-ui/react` (not Radix — APIs differ from common training data).
- Tailwind 4 is used. Class utilities: `cn()` from `src/lib/utils.ts`.
- Toasts via `sonner` (`toast.success` / `toast.error`).
- Icons via `lucide-react`.
