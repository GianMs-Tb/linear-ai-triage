/**
 * Orchestrates LLM-based triage for a Linear issue (title + description).
 */
export class TriageService {
  /**
   * @param {{ provider: { triageIssue: (issue: { title: string; description: string }) => Promise<import('../../schemas/triageResult.schema.js').TriageResult> } }} deps
   */
  constructor({ provider }) {
    this.provider = provider;
  }

  /**
   * Classifies an issue and returns structured triage metadata.
   *
   * @param {{ title: string; description: string }} issue
   * @returns {Promise<import('../../schemas/triageResult.schema.js').TriageResult>}
   */
  async classifyIssue(issue) {
    try {
      return await this.provider.triageIssue({
        title: issue.title,
        description: issue.description ?? '',
      });
    } catch (error) {
      throw error;
    }
  }
}
