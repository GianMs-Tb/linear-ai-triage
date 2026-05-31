import { MockLlmProvider } from './mock.provider.js';
import { OpenAiLlmProvider } from './openai.provider.js';
import { AnthropicLlmProvider } from './anthropic.provider.js';

/**
 * Factory: selects LLM provider from environment.
 * @param {import('../../../config/env.js').ReturnType<typeof import('../../../config/env.js').loadEnv>} env
 */
export function createLlmProvider(env) {
  switch (env.LLM_PROVIDER) {
    case 'openai':
      return new OpenAiLlmProvider({
        apiKey: env.OPENAI_API_KEY,
        model: env.OPENAI_MODEL,
      });
    case 'anthropic':
      return new AnthropicLlmProvider({
        apiKey: env.ANTHROPIC_API_KEY,
        model: env.ANTHROPIC_MODEL,
      });
    case 'mock':
    default:
      return new MockLlmProvider();
  }
}
