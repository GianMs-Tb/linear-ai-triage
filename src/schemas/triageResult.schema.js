import { z } from 'zod';

export const CategoriaEnum = z.enum(['Bug', 'Feature']);
export const PrioridadEnum = z.enum(['Alta', 'Media', 'Baja']);

/** Structured output expected from the LLM triage step. */
export const triageResultSchema = z.object({
  categoria: CategoriaEnum,
  prioridad: PrioridadEnum,
  falta_info: z.boolean(),
});

/**
 * @typedef {z.infer<typeof triageResultSchema>} TriageResult
 */

/**
 * Parses and normalizes raw LLM JSON output.
 * @param {unknown} raw
 * @returns {import('./triageResult.schema.js').TriageResult}
 */
export function parseTriageResult(raw) {
  return triageResultSchema.parse(raw);
}
