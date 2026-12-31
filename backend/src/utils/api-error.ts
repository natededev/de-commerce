/**
 * ApiError — intentional, client-safe errors.
 *
 * Throw this for failures that carry a meaningful, user-facing message
 * (e.g., "Product is out of stock"). The global error handler forwards its
 * statusCode and message to the client verbatim. Any other error is logged
 * server-side and returned as a generic 500 so internal details never leak.
 */
export class ApiError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}