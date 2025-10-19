import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { correlationIdStore, generateCorrelationId } from '@/lib/logger/correlation';
import { logger } from '@/lib/logger';

/**
 * Next.js middleware to add correlation IDs to all requests
 * This runs on all routes and ensures every request has a unique correlation ID
 * for tracking across async operations and logs
 */
export function middleware(request: NextRequest) {
  const correlationId = generateCorrelationId();

  try {
    // Run the request within the correlation ID context
    // Note: AsyncLocalStorage only works in server-side contexts
    return correlationIdStore.run(correlationId, () => {
      // Clone the response to add headers
      const response = NextResponse.next();

      // Add correlation ID to response headers for client-side debugging
      response.headers.set('X-Correlation-Id', correlationId);

      return response;
    });
  } catch (error) {
    // If middleware fails, log the error and continue
    logger.error('Middleware error', {
      error: error instanceof Error ? error : new Error(String(error)),
      errorMessage: error instanceof Error ? error.message : String(error),
      correlationId,
      url: request.url,
    });

    // Return a basic response on error
    const response = NextResponse.next();
    response.headers.set('X-Correlation-Id', correlationId);
    return response;
  }
}

/**
 * Matcher configuration to include all app routes
 * Excludes static files, images, and favicon
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
