# BoldFolio

**AI-powered career coaching and resume builder.** BoldFolio helps people whose capability outpaces their credentials (self-taught developers, career changers, early-career candidates) present their experience honestly and effectively for a specific job.

**Live app: [boldfolio.vercel.app](https://boldfolio.vercel.app)** · Built by [Ayuba Garba](https://ayubagarba.com) · [Project write-up](https://ayubagarba.com/projects/boldfolio)

---

## What it does

Two candidates with the same skills can get very different outcomes because of how they present themselves. BoldFolio gives mentor-level guidance without the cost of a career coach.

| Feature | What you get |
|---|---|
| **Tailored documents** | Generates a resume, cover letter, or personal statement written for one specific job description. |
| **Gap analysis** | Compares your experience with the job's requirements. Shows what is missing, what can be reframed, and asks clarifying questions before writing. |
| **Honesty check** | Every bullet is reviewed and flagged as `legitimate`, `stretch`, or `fabrication`, so every claim stays anchored to something real. |
| **Knowledge base** | Store your projects, achievements, and experience. Relevant items are found by semantic search against the job description. |
| **AI mentor** | Coaching that adapts to your personality: reframing weaknesses, interview preparation, and confidence building. |
| **Job targets** | Paste a job description or a job posting URL and it is parsed into structured requirements. |
| **CV import** | Upload an existing PDF or DOCX CV to build your profile from. |
| **Export** | Download finished documents as PDF or DOCX. |
| **Bring your own model** | Use Claude (default), GPT-4o, Gemini, or Perplexity, and optionally supply your own API keys. |

## How resume generation works

A single request runs a multi-step pipeline (`src/app/api/resume/generate/route.ts`):

1. Fetch the user profile, active CV, job target, and knowledge-base items in parallel.
2. Run a semantic search over the knowledge base against the job description.
3. Run a **gap analysis** (LLM) that returns gaps and clarifying questions as JSON.
4. If the user has not answered the questions yet, return them to the client first.
5. Generate the document (LLM) with per-section confidence scores.
6. Parse `[STRETCH]` tags for honesty review.
7. Run the **honesty check** (LLM), flagging each bullet.
8. Save the document and the gap analysis to the database.

## Tech stack

- **Framework:** [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript
- **UI:** Tailwind CSS 4, shadcn/ui on Base UI, lucide-react, sonner
- **Backend:** Supabase (Postgres, Auth, Storage) with Row Level Security on every table
- **Search:** pgvector with OpenAI `text-embedding-3-small` embeddings (1536 dimensions)
- **LLMs:** Anthropic Claude, OpenAI, Google Gemini, Perplexity behind one provider interface (`src/lib/llm`)
- **Documents:** `@react-pdf/renderer` and `docx` for export; `pdf-parse` and `mammoth` for CV parsing; `cheerio` for job-posting scraping
- **Hosting:** Vercel

## Project structure

```
src/
  app/
    (auth)/        login and signup
    (app)/         protected pages: dashboard, cv, knowledge-base, job-target,
                   resume, mentor, profile, settings
    api/           route handlers (all require an authenticated user)
    onboarding/    first-run onboarding
  components/      UI grouped by feature, plus shadcn/ui primitives
  lib/
    llm/           unified provider interface (Claude, GPT-4, Gemini, Perplexity)
    embeddings/    embedding generation and semantic search
    prompts/       gap analysis, resume, cover letter, personal statement,
                   honesty check, and mentor prompts
    supabase/      browser, server, and admin clients
  proxy.ts         auth and onboarding redirects (Next.js middleware)
supabase/
  migrations/      001–016 SQL migrations
```

## Run it locally

### Prerequisites

- Node.js 20 or newer
- A [Supabase](https://supabase.com) project
- An OpenAI API key (always required, because all embeddings use OpenAI)
- An API key for at least one chat provider (Anthropic is the default)

### 1. Install

```bash
git clone https://github.com/ayubagarba10/boldfolio.git
cd boldfolio
npm install
```

### 2. Set up the database

Run the SQL files in `supabase/migrations/` in order (`001` to `016`) in the Supabase SQL editor, or with the Supabase CLI. Migration `001` enables the `pgvector` extension, and `011` creates the `search_knowledge_base()` function used for semantic search.

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only, never expose to the browser

# LLM providers (only the ones you use; OpenAI is always needed for embeddings)
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=
PERPLEXITY_API_KEY=

# Embeddings
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=1536

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Other commands

```bash
npm run build   # production build (also type-checks)
npm run start   # serve the production build
```

## Security notes

- `.env*` files are git-ignored. Never commit API keys or the Supabase service-role key.
- Row Level Security is enabled on every table. The service-role client is used only for storage and admin tasks.
- Users can supply their own LLM API keys, which are stored in their profile row.

## Deployment

The app deploys to [Vercel](https://vercel.com) from the `master` branch. Add the same environment variables in the Vercel project settings, setting `NEXT_PUBLIC_APP_URL` to the production URL.

## Contact

Built by **Ayuba Garba** · [ayubagarba.com](https://ayubagarba.com) · [GitHub](https://github.com/ayubagarba10) · [LinkedIn](https://www.linkedin.com/in/ayuba-garba-61a614345)
