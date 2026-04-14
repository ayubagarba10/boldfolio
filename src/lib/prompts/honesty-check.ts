export function buildHonestyCheckPrompt(
  resumeContent: Record<string, unknown>,
  kbItems: { id: string; title: string; description: string }[],
  cvRawText: string
): string {
  return `You are an ethics reviewer for AI-generated resumes. Your job is to flag claims that could be considered dishonest or misleading.

## RULES
- "legitimate" = true thing presented in a favorable, professional way
- "stretch" = technically true but potentially misleading (e.g., overstated impact)
- "fabrication" = invented, exaggerated to the point of being false, or unsupported by any evidence provided

## EVIDENCE BASE (what we know the candidate actually did)
Knowledge Base Items:
${kbItems.map(i => `- ${i.title}: ${i.description}`).join('\n') || 'None'}

CV Raw Text (excerpt):
${cvRawText?.slice(0, 2000) ?? 'Not available'}

## RESUME TO REVIEW
${JSON.stringify(resumeContent, null, 2).slice(0, 4000)}

## TASK
Review every substantive claim in the resume. Return JSON only:
{
  "flags": [
    {
      "claim": "exact text of the claim",
      "section": "summary|experience|projects|skills",
      "flag": "legitimate|stretch|fabrication",
      "note": "brief explanation",
      "suggestion": "how to adjust if stretch or fabrication"
    }
  ],
  "overall_honesty_score": 0,
  "summary": "1-2 sentence overall assessment"
}`
}
