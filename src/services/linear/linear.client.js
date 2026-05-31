import { AppError } from '../../utils/errors.js';

const LINEAR_API_URL = 'https://api.linear.app/graphql';

/**
 * Minimal Linear GraphQL client for posting triage results back to issues.
 */
export class LinearClient {
  /**
   * @param {{ apiKey: string }} config
   */
  constructor({ apiKey }) {
    this.apiKey = apiKey;
  }

  /**
   * @param {string} query
   * @param {Record<string, unknown>} [variables]
   */
  async graphql(query, variables = {}) {
    try {
      const response = await fetch(LINEAR_API_URL, {
        method: 'POST',
        headers: {
          Authorization: this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query, variables }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new AppError(`Linear API HTTP error (${response.status})`, {
          statusCode: 502,
          code: 'LINEAR_API_ERROR',
          cause: body,
        });
      }

      const result = await response.json();

      if (result.errors?.length) {
        throw new AppError('Linear GraphQL returned errors', {
          statusCode: 502,
          code: 'LINEAR_GRAPHQL_ERROR',
          cause: result.errors,
        });
      }

      return result.data;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError('Failed to call Linear API', {
        statusCode: 502,
        code: 'LINEAR_API_ERROR',
        cause: error,
      });
    }
  }

  /**
   * Adds an internal comment with triage results on the issue.
   *
   * @param {string} issueId
   * @param {import('../../schemas/triageResult.schema.js').TriageResult} triage
   */
  async commentTriageResult(issueId, triage) {
    const body = [
      '🤖 **AI Triage Automator**',
      '',
      `| Campo | Valor |`,
      `|-------|-------|`,
      `| Categoría | ${triage.categoria} |`,
      `| Prioridad | ${triage.prioridad} |`,
      `| Falta información | ${triage.falta_info ? 'Sí' : 'No'} |`,
      '',
      '_Generado automáticamente por linear-ai-triage._',
    ].join('\n');

    const mutation = `
      mutation CommentCreate($issueId: String!, $body: String!) {
        commentCreate(input: { issueId: $issueId, body: $body }) {
          success
        }
      }
    `;

    return this.graphql(mutation, { issueId, body });
  }
}
