import { parseLinearWebhook, toIssueInput } from '../schemas/linearWebhook.schema.js';
import { ValidationError } from '../utils/errors.js';

/**
 * Core domain flow: validate Linear payload → LLM triage → optional Linear update.
 */
export class IssueProcessorService {
  /**
   * @param {{
   *   triageService: import('./llm/triage.service.js').TriageService;
   *   linearClient?: import('./linear/linear.client.js').LinearClient | null;
   *   applyTriageToLinear?: boolean;
   * }} deps
   */
  constructor({ triageService, linearClient = null, applyTriageToLinear = false }) {
    this.triageService = triageService;
    this.linearClient = linearClient;
    this.applyTriageToLinear = applyTriageToLinear;
  }

  /**
   * Processes a raw Linear webhook body for a new/updated issue.
   *
   * @param {unknown} webhookBody - Raw JSON body from Linear
   * @returns {Promise<{
   *   issueId: string;
   *   identifier?: string;
   *   triage: import('../schemas/triageResult.schema.js').TriageResult;
   *   appliedToLinear: boolean;
   * }>}
   */
  async processNewIssue(webhookBody) {
    try {
      const payload = parseLinearWebhook(webhookBody);

      if (payload.type !== 'Issue') {
        throw new ValidationError(
          `Unsupported webhook type "${payload.type}". Only Issue events are handled.`,
        );
      }

      const issue = toIssueInput(payload);

      const triage = await this.triageService.classifyIssue({
        title: issue.title,
        description: issue.description,
      });

      let appliedToLinear = false;

      if (this.applyTriageToLinear && this.linearClient) {
        await this.linearClient.commentTriageResult(issue.issueId, triage);
        appliedToLinear = true;
      }

      return {
        issueId: issue.issueId,
        identifier: issue.identifier,
        triage,
        appliedToLinear,
      };
    } catch (error) {
      if (error.name === 'ZodError') {
        throw new ValidationError('Invalid Linear webhook payload', error);
      }
      throw error;
    }
  }
}
