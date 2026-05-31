import express from 'express';
import { createWebhookRouter } from './routes/webhook.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { verifyLinearSignature } from './middleware/verifyLinearSignature.js';

/**
 * Builds the Express application with injected dependencies (test-friendly).
 *
 * @param {{
 *   linearWebhookHandler: import('express').RequestHandler;
 *   linearWebhookSecret?: string;
 * }} deps
 */
export function createApp({ linearWebhookHandler, linearWebhookSecret }) {
  const app = express();

  // Preserve raw body for optional Linear HMAC verification
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );

  app.get('/health', (_req, res) => {
    res.status(200).json({ ok: true, service: 'linear-ai-triage' });
  });

  app.use(
    '/webhook',
    verifyLinearSignature(linearWebhookSecret),
    createWebhookRouter({ linearWebhookHandler }),
  );

  app.use(errorHandler);

  return app;
}
