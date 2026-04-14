/**
 * Extracts and parses JSON from LLM responses that may be wrapped in markdown code blocks.
 * Claude and other LLMs sometimes return: ```json\n{...}\n``` instead of raw JSON.
 */
export function extractJSON(text: string): unknown {
  // Strip leading/trailing whitespace
  const trimmed = text.trim()

  // Remove markdown code block wrappers (```json ... ``` or ``` ... ```)
  const stripped = trimmed
    .replace(/^```(?:json)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim()

  return JSON.parse(stripped)
}
