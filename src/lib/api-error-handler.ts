import { NextRequest, NextResponse } from 'next/server';
import { logger, sanitizeHeaders, sanitizeUrl } from '@/lib/logger';
import { correlationIdStore } from '@/lib/logger/correlation';

/**
 * Operational errors are expected errors that are part of normal application flow
 * These should return appropriate HTTP status codes and safe error messages
 */
class OperationalError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code?: string
  ) {
    super(message);
    this.name = 'OperationalError';
  }
}

/**
 * Common operational errors
 */
export class BadRequestError extends OperationalError {
  constructor(message = 'Bad Request', code?: string) {
    super(message, 400, code);
    this.name = 'BadRequestError';
  }
}

export class UnauthorizedError extends OperationalError {
  constructor(message = 'Unauthorized', code?: string) {
    super(message, 401, code);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends OperationalError {
  constructor(message = 'Forbidden', code?: string) {
    super(message, 403, code);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends OperationalError {
  constructor(message = 'Not Found', code?: string) {
    super(message, 404, code);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends OperationalError {
  constructor(message = 'Conflict', code?: string) {
    super(message, 409, code);
    this.name = 'ConflictError';
  }
}

export class ValidationError extends OperationalError {
  constructor(message = 'Validation Failed', code?: string) {
    super(message, 422, code);
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends OperationalError {
  constructor(message = 'Too Many Requests', code?: string) {
    super(message, 429, code);
    this.name = 'RateLimitError';
  }
}

export class InternalServerError extends OperationalError {
  constructor(message = 'Internal Server Error', code?: string) {
    super(message, 500, code);
    this.name = 'InternalServerError';
  }
}

/**
 * Determine if an error is an operational error (expected)
 * @param error - Error to check
 * @returns True if error is operational
 */
function isOperationalError(error: unknown): error is OperationalError {
  return error instanceof OperationalError;
}

/**
 * Sanitize error message for production
 * Don't expose internal error details to clients in production
 * @param error - Error object
 * @param message - Error message
 * @returns Sanitized error message
 */
function sanitizeErrorMessage(error: unknown, message: string): string {
  // In development, show full error messages
  if (process.env.NODE_ENV === 'development') {
    return message;
  }

  // In production, only show safe messages for operational errors
  if (isOperationalError(error)) {
    return message;
  }

  // For programmer errors, return generic message in production
  return 'An unexpected error occurred. Please try again later.';
}

/**
 * Handle API route errors and return appropriate HTTP response
 * @param error - Error object (can be Error, string, or unknown)
 * @param request - Next.js request object
 * @returns Next.js response with error details
 *
 * @example
 * export async function POST(request: NextRequest) {
 *   try {
 *     // Your API logic here
 *   } catch (error) {
 *     return handleApiError(error, request);
 *   }
 * }
 */
export function handleApiError(error: unknown, request: NextRequest): NextResponse {
  // Convert error to Error object if needed
  let errorObj: Error;
  if (error instanceof Error) {
    errorObj = error;
  } else if (typeof error === 'string') {
    errorObj = new Error(error);
  } else {
    errorObj = new Error('Unknown error occurred');
  }

  // Get correlation ID for tracking
  const correlationId = correlationIdStore.get();

  // Determine status code
  const statusCode = isOperationalError(error) ? error.statusCode : 500;

  // Determine error code
  const errorCode = isOperationalError(error) ? error.code : 'INTERNAL_ERROR';

  // Sanitize error message
  const errorMessage = sanitizeErrorMessage(error, errorObj.message);

  // Log the error with full context
  logger.error('API route error', {
    error: errorObj,
    errorMessage: errorObj.message,
    errorStack: errorObj.stack,
    errorCode,
    correlationId,
    statusCode,
    method: request.method,
    url: sanitizeUrl(request.url),
    headers: sanitizeHeaders(Object.fromEntries(request.headers)),
    failedOperation: 'api-request',
  });

  // Build error response body
  const responseBody: {
    error: string;
    message: string;
    code?: string;
    correlationId?: string;
    timestamp: string;
  } = {
    error: errorObj.name,
    message: errorMessage,
    code: errorCode,
    correlationId,
    timestamp: new Date().toISOString(),
  };

  // Return error response
  const response = NextResponse.json(responseBody, { status: statusCode });

  // Add correlation ID to response headers
  if (correlationId) {
    response.headers.set('X-Correlation-Id', correlationId);
  }

  return response;
}

/**
 * Higher-order function to wrap API route handlers with error handling
 * @param handler - API route handler function
 * @returns Wrapped handler with error handling
 *
 * @example
 * export const POST = withErrorHandling(async (request: NextRequest) => {
 *   // Your API logic here
 *   // Any errors will be automatically caught and handled
 *   const data = await fetchData();
 *   return NextResponse.json(data);
 * });
 */
export function withErrorHandling<T extends (request: NextRequest, ...args: unknown[]) => Promise<NextResponse>>(
  handler: T
): T {
  return (async (request: NextRequest, ...args: unknown[]) => {
    try {
      return await handler(request, ...args);
    } catch (error) {
      return handleApiError(error, request);
    }
  }) as T;
}

/**
 * Parse and validate request body with error handling
 * @param request - Next.js request object
 * @returns Parsed request body
 * @throws BadRequestError if body is invalid JSON
 *
 * @example
 * const body = await parseRequestBody(request);
 */
export async function parseRequestBody<T = unknown>(request: NextRequest): Promise<T> {
  try {
    const body = await request.json();
    return body as T;
  } catch {
    throw new BadRequestError('Invalid JSON in request body', 'INVALID_JSON');
  }
}

/**
 * Assert that a value is truthy, throw NotFoundError if not
 * @param value - Value to assert
 * @param message - Error message
 * @throws NotFoundError if value is falsy
 *
 * @example
 * const user = await getUser(id);
 * assertExists(user, 'User not found');
 */
export function assertExists<T>(
  value: T | null | undefined,
  message = 'Resource not found'
): asserts value is T {
  if (!value) {
    throw new NotFoundError(message, 'NOT_FOUND');
  }
}

/**
 * Assert that a condition is true, throw BadRequestError if not
 * @param condition - Condition to assert
 * @param message - Error message
 * @throws BadRequestError if condition is false
 *
 * @example
 * assertValid(email.includes('@'), 'Invalid email address');
 */
export function assertValid(
  condition: boolean,
  message = 'Validation failed'
): asserts condition {
  if (!condition) {
    throw new ValidationError(message, 'VALIDATION_ERROR');
  }
}
