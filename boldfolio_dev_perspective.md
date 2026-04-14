# BoldFolio — Developer Perspective

How this was built, why it was built this way, and what was learned.

---

## 1. Project Overview

BoldFolio is an AI-powered resume builder and career coaching platform built on Next.js 16 (App Router), TypeScript, Tailwind CSS v4, and shadcn/ui, backed entirely by Supabase (authentication, PostgreSQL, pgvector, and file storage) with a pluggable multi-LLM backend supporting Claude (default), GPT-4, Gemini, and Perplexity. The codebase spans 69 TypeScript/TSX files, 12 database migrations, and was built across 3 public build sessions. It is not a toy — the pipeline handles semantic search via vector embeddings, streaming SSE for real-time chat, multi-step LLM orchestration, document parsing (PDF and DOCX), Word export, and row-level security for multi-tenant data isolation.

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Client Layer                                               │
│  React 19 · shadcn/ui · Tailwind v4 · react-markdown        │
│  Server Components (default) + Client Components (selective)│
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│  Next.js 16 App Router                                      │
│  Route groups: (auth) for login/signup · (app) for all      │
│  protected pages                                            │
│  16 API routes across 7 domains (cv, job-target, kb,        │
│  resume, mentor, profile, onboarding)                       │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│  src/lib/ — All Business Logic                              │
│  llm/         → LLM abstraction (4 adapters, 1 interface)   │
│  prompts/     → System prompt builders (4 prompts)          │
│  embeddings/  → OpenAI embedding generation + search        │
│  parsers/     → PDF + DOCX text extraction                  │
│  resume-export/ → DOCX generation via docx package          │
│  supabase/    → Browser + server Supabase client helpers    │
│  utils/       → extractJSON(), general utilities            │
│  profile-completeness.ts → Dashboard % scoring             │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│  Supabase                                                   │
│  PostgreSQL + pgvector · Supabase Auth · File Storage       │
│  RLS policies on all 8 tables                               │
└─────────────────────────────────────────────────────────────┘
```

**Key architectural principles:**

- **Server components are the default.** Client components (`'use client'`) are used only where interactivity is required: the onboarding form, the file dropzone, the chat interface.
- **Route groups without URL segments.** `(auth)` and `(app)` cleanly separate unauthenticated and authenticated surfaces. Middleware redirects unauthenticated users to login; onboarding middleware redirects users who haven't completed setup.
- **All business logic lives in `src/lib/`.** No logic in components. No logic in route files beyond fetch → call lib → store → return.

---

## 3. Tech Stack Choices — With Rationale

### Next.js 16 (App Router)

Server components reduce client-side JavaScript. The App Router's layout system means auth state is checked at the layout level, not duplicated per page. File-based routing maps naturally to the feature domain structure. Route groups (`(auth)`, `(app)`) give clean auth separation without naming artifacts in the URL.

> **Note:** This project uses Next.js 16, which has breaking changes from 14/15. See `AGENTS.md` before modifying any framework-adjacent code.

### Supabase

One service replaces three: Supabase handles authentication (email + OAuth), PostgreSQL for all relational data, pgvector for semantic embeddings, and file storage for CV uploads. This means no token handoff between services, one billing relationship, and one mental model for all data access. Row-level security (RLS) enforces multi-tenant isolation at the database layer — not in application code.

### Multi-LLM Factory Pattern

```typescript
// src/lib/llm/index.ts
getLLMProvider(provider: string, userApiKeys?: UserApiKeys): LLMProvider
```

Every feature that calls an LLM goes through this factory. The factory resolves the provider string → checks for a user-supplied API key → falls back to environment variables → returns a typed `LLMProvider` instance. Features never import `@anthropic-ai/sdk`, `openai`, or `@google/generative-ai` directly. Swapping models is a one-line config change, not a refactor.

The `LLMProvider` interface (`src/lib/llm/types.ts`) defines exactly three methods:

```typescript
interface LLMProvider {
  name: string
  complete(options: LLMCompletionOptions): Promise<LLMCompletionResult>
  stream(options: LLMStreamOptions): Promise<ReadableStream<string>>
  generateEmbedding(text: string): Promise<number[]>
}
```

### Embeddings: Always OpenAI `text-embedding-3-small`

The embedding model is hardcoded regardless of which chat LLM the user selects. The reason is consistency of the vector space: if a user adds KB items under Claude, then switches to GPT-4, a mixed embedding space would degrade similarity search results. One model, fixed, always 1536-dimensional vectors.

### DOCX Export (not PDF)

ATS systems parse Word documents more reliably than PDFs. The `docx` npm package generates programmatic `.docx` output that preserves structure (headings, bullet points, contact info) in a format recruiters can also edit. `@react-pdf/renderer` is also present as a secondary option for display purposes.

### Tailwind v4 (CSS-First Config)

Tailwind v4 moves configuration from `tailwind.config.js` to CSS variables in `globals.css`. There is no `tailwind.config.ts` in this project — that is intentional, not an oversight. Theming is done via CSS custom properties. This changes how custom colors and animations are defined compared to v3.

### shadcn/ui

shadcn is not a component library you install as a dependency. Each component lives in `src/components/ui/` as a file you own. This means customization is a direct file edit, not an override or `className` merge. Every UI component begins life as a shadcn primitive. A custom component (`MarkdownMessage`) was only added when no shadcn primitive covered the need.

---

## 4. Development Phases

### Phase 1 — Foundation (Session 1)

**Scope:** Auth, onboarding, dashboard, profile, LLM layer, landing page.

**What was established:**
- Route group structure: `(auth)` for login/signup, `(app)` for the protected app
- Supabase client/server split: `src/lib/supabase/client.ts` (browser) and `src/lib/supabase/server.ts` (server components, API routes)
- Multi-LLM abstraction layer: factory, interface, all four adapters
- Onboarding enforcement: middleware redirects new users through `OnboardingFlow.tsx` before they reach the app
- Landing page copy and feature grid

**Why this order matters:** The abstractions built in Phase 1 — the LLM factory, the Supabase helper split, the route group structure — are the foundation every subsequent feature builds on. Doing them last would mean retrofitting everything.

### Phase 2 — Core Pipeline (Session 2)

**Scope:** CV upload and parsing, knowledge base with vector embeddings, job target intake, 3-step resume generation, mentor chat with SSE streaming, DOCX export.

**Key files built:**
- `src/app/api/cv/upload/` — multipart file → parse via `pdf-parse` (PDF) or `mammoth` (DOCX) → store parsed JSON
- `src/app/api/knowledge-base/` — KB item CRUD → trigger OpenAI embedding → store 1536-dim vector
- `src/app/api/job-target/` — paste or URL → `cheerio` scrapes job posting → store requirements
- `src/app/api/resume/generate/` — the 3-step LLM pipeline
- `src/app/api/mentor/[id]/message/` — streaming SSE handler
- `src/lib/prompts/` — all four system prompt builders

**Key architectural decision:** Prompt-driven logic. Business rules (gap analysis methodology, honesty check categories, coaching tone) live in system prompts under `src/lib/prompts/`, not in conditional application code. Adding a new coaching style means editing a string map, not a function.

### Phase 4 — Infrastructure, Deployment & Login Debugging (Session 4, 2026-04-13)

**Scope:** Fix persistent login failure, initialize git, push to GitHub, deploy to Vercel.

**What was diagnosed and fixed:**

| Issue | Root cause | Fix |
|---|---|---|
| `Failed to fetch` on login | Trailing space after `NEXT_PUBLIC_SUPABASE_URL` in `.env.local` made the URL invalid | Trimmed trailing spaces from all env var values |
| `ERR_NAME_NOT_RESOLVED` in Chrome | Supabase project was paused; Chrome cached the DNS failure independently of the OS DNS cache | Restored Supabase project; cleared Chrome DNS cache via `chrome://net-internals/#dns` |

**What was set up:**
- Git initialized, initial commit of 103 files (`master` branch)
- Private GitHub repo created: `https://github.com/ayubagarba10/boldfolio`
- Vercel project created, linked to GitHub repo, all 9 env vars added via API
- First deployment: READY at `https://boldfolio-hdbdfwl43-ayubagarbausa-gmailcoms-projects.vercel.app`
- Every future `git push origin master` triggers automatic Vercel redeploy

**Key lesson:** `ipconfig /flushdns` clears the Windows DNS cache. Chrome maintains its own DNS cache independently — `chrome://net-internals/#dns` is the correct fix for `ERR_NAME_NOT_RESOLVED` after a service recovers. Also: trailing whitespace in `.env` files is invisible and produces misleading errors downstream.

---

### Phase 3 — Bug Fixes and Robustness (Session 3, 2026-03-23)

**What was broken, why, and what fixed it:**

| Bug | Root cause | Fix |
|---|---|---|
| `JSON.parse()` crash on LLM responses | Claude wraps JSON in markdown code fences (`\`\`\`json ... \`\`\``) | `extractJSON()` in `src/lib/utils/json-extract.ts` strips fences before parse |
| Resume generated with no CV context | Frontend made GET to a POST-only endpoint; CV fetch failed silently | Added proper `GET /api/cv` endpoint |
| Generation fired against unready state | No pre-flight check; UI auto-triggered generation | Added `GET /api/resume/validate` returning per-check booleans; UI shows checklist |
| Mentor advice unreadable | No markdown renderer in chat; raw symbols displayed | Added `MarkdownMessage` component wrapping `react-markdown` + `remark-gfm` |
| No visibility into pipeline state | No status tracking | Migration 012 adds `parsing_status`, `embedding_status`, `generation_status` columns |

The stacked nature of the bugs was the hardest part. A broken CV fetch made resume *quality* appear broken, not the CV fetch. Specific error messages and pre-flight validation are worth every extra line of code.

---

## 5. Database Design (12 Migrations)

| Migration | What it creates |
|---|---|
| `001_enable_pgvector.sql` | `CREATE EXTENSION vector` — enables pgvector on the Postgres instance |
| `002_create_users_table.sql` | `user_profiles` — onboarding answers, personality type, strengths, weaknesses, fears, career objective, communication style, API key preferences |
| `003_create_cvs_table.sql` | `cvs` — file metadata, `raw_text TEXT`, `parsed_content JSONB` (structured CV sections), active flag |
| `004_create_knowledge_base.sql` | `knowledge_base_items` — title, description, type enum (`project`, `achievement`, `context_note`, `file`), `embedding_vector VECTOR(1536)`, IVFFlat index |
| `005_create_job_targets.sql` | `job_targets` — raw description, URL, `parsed_requirements JSONB` (skills, keywords, responsibilities) |
| `006_create_generated_resumes.sql` | `generated_resumes` — `resume_content JSONB`, `honesty_check_flags JSONB`, `section_confidence_scores JSONB`, `kb_items_used UUID[]`, overall match percentage |
| `007_create_gap_analysis.sql` | `gap_analyses` — linked one-to-one with `generated_resumes`; stores identified gaps, strengths for this role, severity ratings |
| `008_create_mentor_conversations.sql` | `mentor_conversations` — `messages JSONB[]`, topic enum (5 values), title, `updated_at` |
| `009_create_onboarding_responses.sql` | `onboarding_responses` — one row per question per user; audit trail for onboarding answers |
| `010_create_rls_policies.sql` | RLS policies on all 8 tables using `auth.uid()` comparisons; `gap_analyses` policy uses a subquery through `generated_resumes` (no direct `user_id` column) |
| `011_create_kb_search_function.sql` | `search_knowledge_base()` — SQL function using pgvector `<=>` cosine distance operator; called via `supabase.rpc()` |
| `012_add_status_fields.sql` | Adds `parsing_status`, `embedding_status`, `generation_status` columns to `cvs`, `job_targets`, `knowledge_base_items`, `generated_resumes` |

**Notable design details:**

- The IVFFlat index on `embedding_vector` uses `vector_cosine_ops` with `lists=100`. This enables approximate nearest-neighbor search. It requires `VACUUM ANALYZE` after significant data load to be effective.
- `honesty_check_flags` is a `JSONB` array where each element is `{claim, section, flag: "legitimate" | "stretch" | "fabrication", note, suggestion}`. This structure powers the per-claim honesty display in the resume view.
- The `gap_analyses` RLS policy joins through `generated_resumes` to find the `user_id` — correct by design, but indirect. Worth knowing if debugging access issues.
- Migration 012 status fields were added to schema but are **not yet actively written** during pipeline execution. They default to `'completed'`. Active status tracking is pending work.
- Migration 012 must be manually applied in the Supabase SQL editor if the project was already deployed before Session 3.

---

## 6. LLM Integration Architecture

### The Abstraction Layer

`getLLMProvider()` in `src/lib/llm/index.ts` is the only entry point to any LLM. It takes a provider string and optional user API keys, resolves the correct adapter, and returns an `LLMProvider` instance. User keys (stored in `user_profiles.user_api_keys JSONB`) take precedence over environment variables.

The interface (`src/lib/llm/types.ts`):

```typescript
interface LLMProvider {
  name: string
  complete(options: LLMCompletionOptions): Promise<LLMCompletionResult>
  stream(options: LLMStreamOptions): Promise<ReadableStream<string>>
  generateEmbedding(text: string): Promise<number[]>
}
```

Four adapters implement this interface: `claude.ts`, `openai.ts`, `gemini.ts`, `perplexity.ts`.

### The Resume Generation Pipeline (3 LLM Calls)

`POST /api/resume/generate` makes three sequential LLM calls:

**Call 1 — Gap Analysis**
`buildGapAnalysisPrompt()` receives the candidate's profile, CV text, KB items (semantic search results for the job description), and the job description. Returns JSON: `{ identified_gaps, strengths_for_this_role, clarifying_questions, severity }`.

**Call 2 — Resume Generation**
`buildResumeGenerationPrompt()` receives everything from Call 1 plus any user answers to clarifying questions. Returns full resume JSON with sections (summary, experience, projects, skills, education) and confidence scores per section.

**Call 3 — Honesty Check**
`buildHonestyCheckPrompt()` reviews the generated resume against the raw CV and KB items. Returns `flags[]` where each flag rates a claim as `legitimate`, `stretch`, or `fabrication risk`, with a note and suggestion.

All three calls run `extractJSON()` on the response before `JSON.parse()`.

### Streaming Mentor Chat

`POST /api/mentor/[id]/message` streams tokens to the client using Server-Sent Events:

1. `llm.stream()` returns a `ReadableStream<string>` (individual tokens)
2. Each token is encoded as `data: {"token": "..."}` and flushed to the response
3. The full response is accumulated in a `fullResponse` string variable
4. After the stream closes, the complete message is written to Supabase `mentor_conversations.messages`

Conversation history (all prior messages) is passed on every call so the LLM maintains context across the session.

### Embeddings

`src/lib/embeddings/generate.ts` always calls OpenAI `text-embedding-3-small`, producing 1536-dimensional vectors. KB items are embedded as `"${title}: ${description}"`. The `search_knowledge_base()` Supabase RPC function performs cosine similarity search and returns the top-N matching items, which are then passed into resume generation as relevant evidence.

---

## 7. Code Patterns and Conventions

**Parallel data fetching**
API routes and server components use `Promise.all()` to fetch multiple data points in a single await. The dashboard fetches 6 data sources simultaneously. The generate route fetches profile, CV, job target, and KB items in one call before starting the LLM pipeline.

**Prompt-as-config**
`STYLE_ADAPTERS` and `TOPIC_CONTEXT` in `src/lib/prompts/mentor.ts` are string maps. Adding a new coaching style or topic is a string addition to a dictionary — not a new function, not a new code branch. Business rules live in prompts.

**Always `extractJSON()` before `JSON.parse()`**
`src/lib/utils/json-extract.ts` strips markdown code fences before parsing. Every LLM call that feeds `JSON.parse()` goes through this. It is 16 lines. It is the fix that made the resume pipeline functional.

**Pre-flight validation as a named endpoint**
`GET /api/resume/validate` returns a structured object: `{ cvParsed: boolean, jobTargetExists: boolean, profileComplete: boolean, llmKeyAvailable: boolean }`. The UI reads this and renders a checklist. Validation logic lives in the API, not the component.

**Specific error messages**
The generate route returns named error strings (`"AI provider not configured: ..."`, `"Job target has no description. ..."`) rather than generic 500s. Silent failures are the hardest to debug.

**RLS as the security layer**
No manual `WHERE user_id = auth.uid()` in application queries. RLS enforces this at the database layer. Trust the policies.

**Check `src/components/ui/` first**
Before building any UI element, check if a shadcn primitive already exists. `MarkdownMessage` is the only custom component added outside shadcn primitives — and only because no shadcn component rendered markdown in a chat bubble.

---

## 8. Current State and What's Pending

### Working

- Full auth flow with onboarding enforcement
- CV upload — PDF and DOCX parsing, display of parsed sections, active CV management
- Knowledge base — CRUD, vector embeddings via OpenAI, semantic search
- Job target intake — URL scraping via `cheerio`, text paste, requirements parsing
- 3-step resume generation pipeline — gap analysis, generation, honesty check, confidence scores
- AI Mentor chat — SSE streaming, 5 coaching topics, personality-adaptive tone, markdown rendering
- Resume DOCX export
- Pre-flight validation checklist
- Profile completeness scoring

### Pending / Known Gaps

- `parsing_status`, `embedding_status`, `generation_status` fields exist in the schema but are not actively written during pipeline execution (default to `'completed'`)
- Recruiter simulation view renders raw markdown (same class of issue as mentor chat before Session 3)
- No retry logic for failed LLM calls
- `max_tokens` limits (5000 for resume generation, 3000 for gap analysis) can be exceeded on long job descriptions
- Migration `012_add_status_fields.sql` must be manually applied in Supabase if not already done
- `NEXT_PUBLIC_APP_URL` on Vercel still set to `http://localhost:3000` — needs updating to production URL
- Supabase Auth redirect URLs not yet updated for production domain (email confirmation may fail in production)
- Custom domain not yet configured on Vercel

---

## 9. Lessons Learned

**1. Design the abstraction first — then pay it off in every feature.**
The LLM factory, Supabase client/server split, and route group structure were an hour of upfront design in Phase 1 that made every subsequent feature straightforward. Features that need to swap AI models, access the database server-side, or enforce auth boundaries all work the same way because the abstraction was there from the start.

**2. Silent failures are the hardest bugs.**
A broken CV fetch passed `null` context into resume generation. The output appeared to work but was wrong in ways that weren't obvious from the error. The resume *quality* looked broken, not the CV endpoint. Pre-flight validation and specific error messages exist precisely to surface this class of failure before it reaches the user.

**3. Always sanitize LLM output before parsing.**
LLMs are non-deterministic about whether they return raw JSON or JSON inside a markdown code fence. `extractJSON()` is 16 lines. Apply it before every `JSON.parse()` on LLM output — no exceptions.

**4. Prompt-driven logic scales better than conditional code.**
The `TOPIC_CONTEXT` map and `STYLE_ADAPTERS` map in `mentor.ts` encode the AI's behavior for each coaching topic and communication style as strings. Adding a new topic is a string. Changing the tone for a style is a string edit. If these were `if/else` branches or class hierarchies, extending them would require code changes in multiple places.

**5. One service for everything reduces coordination overhead.**
Supabase as a single backend for auth, relational data, vector search, and file storage meant no token handoff between systems, no cross-service auth, and one mental model. The initial setup cost was lower than managing separate auth, database, and storage services, and debugging data access issues is simpler when everything goes through one client.
