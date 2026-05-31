import { parseTriageResult } from '../../../schemas/triageResult.schema.js';

/**
 * Deterministic mock provider for local dev and unit tests (no API cost).
 * Uses simple heuristics on title/description.
 */
export class MockLlmProvider {
  /**
   * @param {{ title: string; description: string }} issue
   * @returns {Promise<import('../../../schemas/triageResult.schema.js').TriageResult>}
   */
  async triageIssue(issue) {
    const text = `${issue.title} ${issue.description}`.toLowerCase();

    const categoria =
      /bug|error|crash|fix|broken|regression|fallo|incidencia/.test(text)
        ? 'Bug'
        : 'Feature';

    const prioridad = /critical|urgent|blocker|p0|alta|production|seguridad/.test(
      text,
    )
      ? 'Alta'
      : /minor|low|cosmetic|baja|nice to have/.test(text)
        ? 'Baja'
        : 'Media';

    const falta_info =
      issue.title.trim().length < 5 ||
      (!issue.description?.trim() && issue.title.trim().length < 20);

    return parseTriageResult({ categoria, prioridad, falta_info });
  }
}
