# Dev Log — 2026-03-23
**Project:** BoldFolio | **Part:** 3

## Problem Noticed
Two major issues appeared after the core app was built and functional:

1. Resume generation was failing every time — the user filled in all their information, uploaded a CV, added a job target, and clicked generate, but got a generic error with no explanation.
2. The AI mentor's coaching responses were completely unreadable — all the AI's advice was showing up as raw symbols (`#`, `**`, `---`, `|`) instead of formatted text.

## Root Cause

**Resume generation failure — two bugs stacked on top of each other:**
- Claude (the AI) sometimes wraps its JSON responses inside markdown code blocks (` ```json ... ``` `). The code was calling `JSON.parse()` directly on the raw response, which threw a syntax error when the code fence was present. This was the main crash.
- The CV the user uploaded was never actually being passed to the generation call. The frontend was making a GET request to a POST-only endpoint (`/api/cv/upload`), failing silently, so `cvId` stayed null and every resume was generated without any CV context.
- There was also no pre-flight check — generation fired immediately on page load with no validation that the CV, job target, and AI service were all ready.

**Mentor markdown issue:**
- The mentor chat page was rendering `{msg.content}` as raw text in a div. No markdown parsing library was installed. Every `#`, `**`, `---`, and `|` in the AI's response showed up literally on screen.

## How It Was Fixed

**Resume generation:**
- Created a `extractJSON()` utility (`src/lib/utils/json-extract.ts`) that strips markdown code fences before calling `JSON.parse()`. Applied to all 3 LLM calls in the generate route.
- Created a proper `GET /api/cv` endpoint so the frontend can fetch the user's active CV before generation starts.
- Added a prerequisites validation endpoint (`GET /api/resume/validate`) that checks whether the CV is parsed, job target exists, profile is complete, and the AI API key is set.
- Rewrote the resume generation page to show a pre-generation checklist with green/red indicators. Generation no longer auto-fires — the user sees what's ready and clicks Generate themselves.
- Error messages now return the specific failure reason instead of a generic "something went wrong."
- Added a database migration (`012_add_status_fields.sql`) adding `parsing_status`, `embedding_status`, and `generation_status` fields to track pipeline state.

**Mentor markdown:**
- Installed `react-markdown` and `remark-gfm` (for tables).
- Created a `MarkdownMessage` component (`src/components/ui/markdown-message.tsx`) with custom Tailwind renderers for every markdown element: headings, bold, tables, blockquotes, horizontal rules, lists, code blocks, links.
- Applied it to AI message bubbles and the live streaming bubble. User messages stay as plain text.

## Files Changed
- `src/lib/utils/json-extract.ts` *(created)*
- `src/app/api/cv/route.ts` *(created)*
- `src/app/api/resume/validate/route.ts` *(created)*
- `src/app/api/resume/generate/route.ts` *(modified)*
- `src/app/(app)/resume/[id]/page.tsx` *(modified)*
- `src/types/database.ts` *(modified)*
- `supabase/migrations/012_add_status_fields.sql` *(created)*
- `src/components/ui/markdown-message.tsx` *(created)*
- `src/app/(app)/mentor/[id]/page.tsx` *(modified)*

## What I Learned
AI APIs can return the same data in slightly different formats depending on context — always sanitize LLM output before parsing it, never assume it's clean JSON. Also: a silent failure in the wrong place (the CV fetch) can make a completely unrelated feature (resume quality) appear broken, which is why pre-flight validation and specific error messages are worth the extra work.

---

## Quick Reference Card

```
  Date:        2026-03-23
  Project:     BoldFolio
  Part:        Part 3
  Fixed:       Resume generation crash (JSON parse) + CV not passed + AI mentor raw markdown
  Dev log:     devlog_2026-03-23_resume-generation-and-markdown-fix.md
  Briefing:    next_session_briefing_2026-03-23.md
  Posts:       social_posts_2026-03-23.md
  Posts ready: LinkedIn ✓  Facebook ✓  Instagram ✓
```
