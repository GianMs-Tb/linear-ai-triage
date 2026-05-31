import { AppError } from '../../../utils/errors.js';
import { parseTriageResult } from '../../../schemas/triageResult.schema.js';
import {
  TRIAGE_SYSTEM_PROMPT,
  buildTriageUserMessage,
} from '../triagePrompt.js';

/**
 * Anthropic Messages API integration.
 */
export class AnthropicLlmProvider {
  /**
   * @param {{ apiKey: string; model: string }} config
   */
  constructor({ apiKey, model }) {
    this.apiKey = apiKey;
    this.model = model;
  }

  /**
   * @param {{ title: string; description: string }} issue
   * @returns {Promise<import('../../../schemas/triageResult.schema.js').TriageResult>}
   */
  async triageIssue(issue) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 256,
          temperature: 0.1,
          system: TRIAGE_SYSTEM_PROMPT,
          messages: [
            {
              role: 'user',
              content: buildTriageUserMessage(issue),
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new AppError(`Anthropic API error (${response.status})`, {
          statusCode: 502,
          code: 'LLM_PROVIDER_ERROR',
          cause: errorBody,
        });
      }

      const data = await response.json();
      const textBlock = data.content?.find((block) => block.type === 'text');
      const content = textBlock?.text;

      if (!content) {
        throw new AppError('Anthropic returned an empty response', {
          statusCode: 502,
          code: 'LLM_EMPTY_RESPONSE',
        });
      }

      const jsonText = content.replace(/```json|```/g, '').trim();
      return parseTriageResult(JSON.parse(jsonText));
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to triage issue with Anthropic', {
        statusCode: 502,
        code: 'LLM_PROVIDER_ERROR',
        cause: error,
      });
    }
  }
}
