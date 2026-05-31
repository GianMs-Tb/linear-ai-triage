import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createApp } from '../../src/app.js';
import { createLinearWebhookHandler } from '../../src/handlers/linearWebhook.handler.js';
import { IssueProcessorService } from '../../src/services/issueProcessor.service.js';
import { TriageService } from '../../src/services/llm/triage.service.js';
import { MockLlmProvider } from '../../src/services/llm/providers/mock.provider.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(
  readFileSync(join(__dirname, '../fixtures/linearIssueCreated.json'), 'utf-8'),
);

describe('POST /webhook/linear', () => {
  let app;

  beforeEach(() => {
    const triageService = new TriageService({ provider: new MockLlmProvider() });
    const issueProcessor = new IssueProcessorService({ triageService });
    const handler = createLinearWebhookHandler({ issueProcessor });

    app = createApp({ linearWebhookHandler: handler });
  });

  it('returns 200 with triage JSON for valid payload', async () => {
    const response = await request(app)
      .post('/webhook/linear')
      .send(fixture)
      .expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      issueId: 'issue-uuid-123',
      triage: {
        categoria: 'Bug',
        prioridad: 'Alta',
        falta_info: false,
      },
    });
  });

  it('returns 400 for invalid payload', async () => {
    const response = await request(app)
      .post('/webhook/linear')
      .send({ action: 'create' })
      .expect(400);

    expect(response.body.ok).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('exposes health check', async () => {
    await request(app).get('/health').expect(200, { ok: true, service: 'linear-ai-triage' });
  });
});
