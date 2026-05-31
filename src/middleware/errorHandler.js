import { AppError } from '../utils/errors.js';

/**
 * Centralized error handler — maps domain errors to HTTP responses.
 */
export function errorHandler(err, _req, res, _next) {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : 'INTERNAL_ERROR';

  const payload = {
    ok: false,
    error: {
      code,
      message: err.message ?? 'Internal server error',
    },
  };

  if (process.env.NODE_ENV !== 'production' && err.cause) {
    payload.error.details = err.cause;
  }

  if (statusCode >= 500) {
    console.error('[error]', err);
  }

  res.status(statusCode).json(payload);
}
