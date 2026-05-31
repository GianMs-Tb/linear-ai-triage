import { Router } from 'express';

/**
 * Registers webhook routes.
 * @param {{ linearWebhookHandler: import('express').RequestHandler }} handlers
 */
export function createWebhookRouter({ linearWebhookHandler }) {
  const router = Router();

  router.post('/linear', linearWebhookHandler);

  return router;
}
