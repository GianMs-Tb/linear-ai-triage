import crypto from 'node:crypto';
import { UnauthorizedError } from '../utils/errors.js';

/**
 * Verifies Linear webhook HMAC signature (optional, enabled when secret is set).
 * @see https://developers.linear.app/docs/graphql/webhooks
 */
export function verifyLinearSignature(secret) {
  return function linearSignatureMiddleware(req, _res, next) {
    if (!secret) {
      return next();
    }

    try {
      const signature = req.headers['linear-signature'];

      if (!signature || typeof signature !== 'string') {
        throw new UnauthorizedError('Missing Linear-Signature header');
      }

      const rawBody = req.rawBody;

      if (!rawBody) {
        throw new UnauthorizedError(
          'Raw body required for signature verification',
        );
      }

      const expected = crypto
        .createHmac('sha256', secret)
        .update(rawBody)
        .digest('hex');

      const received = Buffer.from(signature, 'hex');
      const expectedBuffer = Buffer.from(expected, 'hex');

      if (
        received.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(received, expectedBuffer)
      ) {
        throw new UnauthorizedError('Invalid Linear webhook signature');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
