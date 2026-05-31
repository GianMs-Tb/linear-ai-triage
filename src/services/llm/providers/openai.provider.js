import { AppError } from '../../../utils/errors.js';
import { parseTriageResult } from '../../../schemas/triageResult.schema.js';
import {
  TRIAGE_SYSTEM_PROMPT,
  buildTriageUserMessage,
} from '../triagePrompt.js';

/**
 * OpenAI Chat Completions integration (JSON mode).
 */
export class OpenAiLlmProvider {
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
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: TRIAGE_SYSTEM_PROMPT },
            { role: 'user', content: buildTriageUserMessage(issue) },
          ],
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new AppError(`OpenAI API error (${response.status})`, {
          statusCode: 502,
          code: 'LLM_PROVIDER_ERROR',
          cause: errorBody,
        });
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new AppError('OpenAI returned an empty response', {
          statusCode: 502,
          code: 'LLM_EMPTY_RESPONSE',
        });
      }

      return parseTriageResult(JSON.parse(content));
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to triage issue with OpenAI', {
        statusCode: 502,
        code: 'LLM_PROVIDER_ERROR',
        cause: error,
      });
    }
  }
}
