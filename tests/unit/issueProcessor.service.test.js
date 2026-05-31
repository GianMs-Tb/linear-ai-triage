import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { IssueProcessorService } from '../../src/services/issueProcessor.service.js';
import { TriageService } from '../../src/services/llm/triage.service.js';
import { MockLlmProvider } from '../../src/services/llm/providers/mock.provider.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(
  readFileSync(join(__dirname, '../fixtures/linearIssueCreated.json'), 'utf-8'),
);

describe('IssueProcessorService', () => {
  const triageService = new TriageService({ provider: new MockLlmProvider() });

  it('processes a valid Linear Issue webhook', async () => {
    const processor = new IssueProcessorService({ triageService });

    const result = await processor.processNewIssue(fixture);

    expect(result.issueId).toBe('issue-uuid-123');
    expect(result.identifier).toBe('ENG-42');
    expect(result.triage).toMatchObject({
      categoria: expect.stringMatching(/Bug|Feature/),
      prioridad: expect.stringMatching(/Alta|Media|Baja/),
      falta_info: expect.any(Boolean),
    });
    expect(result.appliedToLinear).toBe(false);
  });

  it('rejects unsupported webhook types', async () => {
    const processor = new IssueProcessorService({ triageService });

    await expect(
      processor.processNewIssue({ ...fixture, type: 'Comment' }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('posts triage to Linear when enabled', async () => {
    const linearClient = {
      commentTriageResult: vi.fn().mockResolvedValue({ success: true }),
    };

    const processor = new IssueProcessorService({
      triageService,
      linearClient,
      applyTriageToLinear: true,
    });

    const result = await processor.processNewIssue(fixture);

    expect(result.appliedToLinear).toBe(true);
    expect(linearClient.commentTriageResult).toHaveBeenCalledWith(
      'issue-uuid-123',
      result.triage,
    );
  });
});
