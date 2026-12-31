import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/api-error.js';

/**
 * Global error handler.
 *
 * Contract:
 * - ApiError → intentional, client-safe failure: forwarded verbatim.
 * - Anything else → unexpected failure: full details are logged server-side,
 *   the client receives a generic message (details only in development).
 */
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({ success: false, error: error.message });
    return;
  }

  console.error('Unhandled error:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
  });

  const isDevelopment = process.env.NODE_ENV === 'development';
  res.status(500).json({
    success: false,
    error: isDevelopment
      ? error.message || 'Internal server error'
      : 'Internal server error',
    ...(isDevelopment && { stack: error.stack }),
  });
};

/**
 * Shared catch-all for route handlers: forward intentional ApiErrors as-is;
 * log everything else and answer with a generic, route-specific message so
 * internal error details (e.g., PostgREST text) never reach the client.
 */
export const sendRouteError = (
  res: Response,
  error: unknown,
  fallbackMessage: string
): void => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({ success: false, error: error.message });
    return;
  }
  console.error(`${fallbackMessage}:`, error);
  res.status(500).json({ success: false, error: fallbackMessage });
};

export const notFound = (req: Request, _res: Response, _next: NextFunction) => {
  // Forward as an ApiError so errorHandler answers with a clean 404 JSON
  // response; a plain Error would be treated as an unexpected 500 failure.
  _next(new ApiError(404, `Route ${req.originalUrl} not found`));
};

export const asyncHandler = (
  fn: (
    req: Request,
    res: Response,
    next: NextFunction
  ) => Promise<unknown> | unknown
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
