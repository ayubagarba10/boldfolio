# Devlog — 2026-04-13 — Login Fix + GitHub & Vercel Setup

**Project:** BoldFolio
**Session:** Part 4
**Date:** 2026-04-13

---

## What was attempted

After previous build sessions, the login page was throwing a "Failed to fetch" error on every sign-in attempt. The goal for this session was to diagnose the login failure and get the project properly deployed — pushed to GitHub and live on Vercel.

---

## What broke and why

### Issue 1 — Trailing spaces in `.env.local`

The Supabase URL in `.env.local` had a trailing space:

```
NEXT_PUBLIC_SUPABASE_URL=https://gbihsqzaiofvonqbotto.supabase.co 
```

The `dotenv` parser preserves trailing whitespace. This meant the Supabase SDK was constructing URLs like:

```
https://gbihsqzaiofvonqbotto.supabase.co /auth/v1/token
```

That space in the URL makes it invalid — every fetch request failed before it even left the browser. Fixed by trimming the trailing spaces from all four affected lines in `.env.local`.

### Issue 2 — Supabase project was paused

The free-tier Supabase project (`gbihsqzaiofvonqbotto`) had been paused due to inactivity. Restored it via the Supabase dashboard.

### Issue 3 — Chrome DNS cache

After restoring the project and fixing the env var, the error changed to `ERR_NAME_NOT_RESOLVED`. The server was reachable — a server-side health check returned HTTP 401 (correct auth response). But the browser still couldn't resolve the hostname.

Root cause: when the Supabase project was paused, Chrome had cached the DNS failure for that domain. `ipconfig /flushdns` clears the Windows DNS cache but not Chrome's internal DNS cache — Chrome maintains its own.

Fix: `chrome://net-internals/#dns` → "Clear host cache" + `chrome://net-internals/#sockets` → "Flush socket pools". Login worked immediately after.

---

## What was built

### GitHub setup

- Confirmed git was initialized (branch: `master`, zero commits)
- Created private GitHub repo `boldfolio` under account `ayubagarba10` via GitHub API
- Set remote origin with authentication token embedded in URL
- Staged all 103 files (`.gitignore` already excluded `.env*` — no API keys committed)
- Made initial commit and pushed to `master`
- Repo: https://github.com/ayubagarba10/boldfolio

### Vercel setup

- Confirmed no existing `boldfolio` Vercel project (existing projects: `ag-portfolio`, `waypoint`, `waypoint-deploy`)
- Created new Vercel project named `boldfolio`, framework `nextjs`, linked to the GitHub repo
- Added all 9 environment variables via Vercel API (one call per var):
  - `NEXT_PUBLIC_SUPABASE_URL` (plain)
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (plain)
  - `SUPABASE_SERVICE_ROLE_KEY` (encrypted)
  - `ANTHROPIC_API_KEY` (encrypted)
  - `OPENAI_API_KEY` (encrypted)
  - `GOOGLE_GENERATIVE_AI_API_KEY` (encrypted)
  - `PERPLEXITY_API_KEY` (encrypted)
  - `EMBEDDING_MODEL` (plain)
  - `EMBEDDING_DIMENSIONS` (plain)
- Triggered first deployment via Vercel API — status reached `READY`
- Production URL: https://boldfolio-hdbdfwl43-ayubagarbausa-gmailcoms-projects.vercel.app

---

## What still needs to happen

- Update `NEXT_PUBLIC_APP_URL` on Vercel to the production URL (currently still set to `http://localhost:3000`)
- Add the Vercel production URL to Supabase Auth → URL Configuration → Redirect URLs (critical for email confirmation and OAuth flows in production)
- Consider adding a custom domain in Vercel dashboard to shorten the production URL
- Apply migration `012_add_status_fields.sql` in Supabase SQL editor if not yet done

---

## Lessons from this session

**Trailing whitespace in `.env` files is invisible and destructive.** The space after the Supabase URL produced no warning, no helpful error, just `Failed to fetch` — which is also the error for a hundred other things. Always check for trailing spaces when debugging network errors against a URL from an env var.

**`ipconfig /flushdns` is not enough.** Chrome has its own DNS cache independent of the OS. The fix that actually clears it is `chrome://net-internals/#dns`. Worth knowing — searching for this while debugging is slow and the answer is not obvious.

**Verify the server is reachable before debugging client code.** A server-side health check (`WebFetch` to the Supabase `/auth/v1/health` endpoint) returned 401 — which confirmed the server was up and responding, narrowing the issue to the browser/client layer. Without that check, the debugging path would have been much longer.
