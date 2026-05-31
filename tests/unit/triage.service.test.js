import { describe, it, expect } from 'vitest';
import { TriageService } from '../../src/services/llm/triage.service.js';
import { MockLlmProvider } from '../../src/services/llm/providers/mock.provider.js';

describe('TriageService', () => {
  const service = new TriageService({ provider: new MockLlmProvider() });

  it('classifies a clear bug as Bug with Alta priority', async () => {
    const result = await service.classifyIssue({
      title: 'Critical production crash on checkout',
      description: 'Users see 500 error after payment. Blocker for release.',
    });

    expect(result.categoria).toBe('Bug');
    expect(result.prioridad).toBe('Alta');
    expect(result.falta_info).toBe(false);
  });

  it('flags missing information for vague issues', async () => {
    const result = await service.classifyIssue({
      title: 'Fix',
      description: '',
    });

    expect(result.falta_info).toBe(true);
  });

  it('classifies feature requests', async () => {
    const result = await service.classifyIssue({
      title: 'Add export to CSV for reports',
      description: 'Product team wants self-serve export. Nice to have for Q3.',
    });

    expect(result.categoria).toBe('Feature');
  });
});
