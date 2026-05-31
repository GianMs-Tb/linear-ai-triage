import { z } from 'zod';

const linearIssueSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  identifier: z.string().optional(),
  url: z.string().url().optional(),
});

const linearWebhookSchema = z.object({
  action: z.string(),
  type: z.string(),
  data: linearIssueSchema,
  url: z.string().optional(),
  createdAt: z.string().optional(),
  webhookTimestamp: z.number().optional(),
  organizationId: z.string().optional(),
});

/**
 * @typedef {z.infer<typeof linearIssueSchema>} LinearIssue
 * @typedef {z.infer<typeof linearWebhookSchema>} LinearWebhookPayload
 */

/**
 * Validates an incoming Linear webhook body.
 * @param {unknown} body
 * @returns {LinearWebhookPayload}
 */
export function parseLinearWebhook(body) {
  return linearWebhookSchema.parse(body);
}

/**
 * Maps a validated Linear webhook to a minimal issue input for triage.
 * @param {LinearWebhookPayload} payload
 * @returns {{ issueId: string; title: string; description: string; identifier?: string; url?: string }}
 */
export function toIssueInput(payload) {
  const { data } = payload;
  return {
    issueId: data.id,
    title: data.title,
    description: data.description ?? '',
    identifier: data.identifier,
    url: data.url,
  };
}
