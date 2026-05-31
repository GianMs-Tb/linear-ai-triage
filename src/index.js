import 'dotenv/config';
import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import { createLlmProvider } from './services/llm/providers/index.js';
import { TriageService } from './services/llm/triage.service.js';
import { LinearClient } from './services/linear/linear.client.js';
import { IssueProcessorService } from './services/issueProcessor.service.js';
import { createLinearWebhookHandler } from './handlers/linearWebhook.handler.js';

/**
 * Application entry point — wires dependencies and starts HTTP server.
 */
async function main() {
  try {
    const env = loadEnv();

    const llmProvider = createLlmProvider(env);
    const triageService = new TriageService({ provider: llmProvider });

    const linearClient = env.LINEAR_API_KEY
      ? new LinearClient({ apiKey: env.LINEAR_API_KEY })
      : null;

    const issueProcessor = new IssueProcessorService({
      triageService,
      linearClient,
      applyTriageToLinear: env.LINEAR_APPLY_TRIAGE,
    });

    const linearWebhookHandler = createLinearWebhookHandler({ issueProcessor });

    const app = createApp({
      linearWebhookHandler,
      linearWebhookSecret: env.LINEAR_WEBHOOK_SECRET,
    });

    app.listen(env.PORT, () => {
      console.log(
        `[linear-ai-triage] listening on :${env.PORT} (provider=${env.LLM_PROVIDER})`,
      );
    });
  } catch (error) {
    console.error('[startup] Failed to boot application:', error);
    process.exit(1);
  }
}

main();
