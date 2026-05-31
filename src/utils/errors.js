/**
 * Base application error with HTTP status mapping.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {object} [options]
   * @param {number} [options.statusCode]
   * @param {string} [options.code]
   * @param {unknown} [options.cause]
   */
  constructor(message, { statusCode = 500, code = 'INTERNAL_ERROR', cause } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

export class ValidationError extends AppError {
  constructor(message, cause) {
    super(message, { statusCode: 400, code: 'VALIDATION_ERROR', cause });
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, { statusCode: 401, code: 'UNAUTHORIZED' });
    this.name = 'UnauthorizedError';
  }
}
