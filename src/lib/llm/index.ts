import type { LLMProvider } from './types'
import type { LlmProvider } from '@/types/database'

export function getLLMProvider(
  preferredLLM: LlmProvider | string,
  userApiKeys: Record<string, string> = {}
): LLMProvider {
  switch (preferredLLM) {
    case 'gpt4': {
      const { OpenAIProvider } = require('./openai')
      const key = userApiKeys.openai ?? process.env.OPENAI_API_KEY
      if (!key) throw new Error('OpenAI API key not configured')
      return new OpenAIProvider(key)
    }
    case 'gemini': {
      const { GeminiProvider } = require('./gemini')
      const key = userApiKeys.gemini ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY
      if (!key) throw new Error('Google Gemini API key not configured')
      return new GeminiProvider(key)
    }
    case 'perplexity': {
      const { PerplexityProvider } = require('./perplexity')
      const key = userApiKeys.perplexity ?? process.env.PERPLEXITY_API_KEY
      if (!key) throw new Error('Perplexity API key not configured')
      return new PerplexityProvider(key)
    }
    case 'claude':
    default: {
      const { ClaudeProvider } = require('./claude')
      const key = userApiKeys.anthropic ?? process.env.ANTHROPIC_API_KEY
      if (!key) throw new Error('Anthropic API key not configured')
      return new ClaudeProvider(key)
    }
  }
}

export type { LLMProvider, LLMMessage, LLMCompletionOptions, LLMCompletionResult } from './types'
