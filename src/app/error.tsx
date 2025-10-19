'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logNextJSError, isHydrationError } from '@/lib/logger';

/**
 * Next.js Error Page Component
 *
 * This component is automatically used by Next.js to catch errors
 * in nested routes and provides a user-friendly error UI.
 *
 * Features:
 * - Catches errors in page components and nested routes
 * - Logs errors with full Next.js context
 * - Provides retry and navigation options
 * - Shows different UI for hydration vs regular errors
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/error
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const isHydration = isHydrationError(error);

  useEffect(() => {
    // Log the error when the error page mounts
    logNextJSError('Next.js route error', error, {
      environment: 'client',
      pageRoute: window.location.pathname,
      userAgent: navigator.userAgent,
      digest: error.digest,
      errorCode: 'ROUTE_ERROR',
      failedOperation: 'page-render',
    });
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="mx-auto max-w-lg text-center">
        <div className="mb-6 text-8xl">{isHydration ? '💧' : '⚠️'}</div>

        <h1 className="mb-4 text-4xl font-bold">
          {isHydration ? 'Hydration Error' : 'Something went wrong'}
        </h1>

        <p className="mb-8 text-lg text-muted-foreground">
          {isHydration
            ? 'There was a mismatch between server and client rendering. This is usually caused by dynamic content or browser extensions.'
            : 'An unexpected error occurred while loading this page. Please try again or return to the home page.'}
        </p>

        {process.env.NODE_ENV === 'development' && (
          <details className="mb-8 rounded-lg bg-muted p-6 text-left">
            <summary className="cursor-pointer text-sm font-semibold">
              Error Details (Development Only)
            </summary>
            <div className="mt-4 space-y-2">
              <div>
                <strong className="text-xs">Message:</strong>
                <pre className="mt-1 overflow-auto rounded bg-background p-2 text-xs">
                  {error.message}
                </pre>
              </div>
              {error.digest && (
                <div>
                  <strong className="text-xs">Digest:</strong>
                  <pre className="mt-1 overflow-auto rounded bg-background p-2 text-xs">
                    {error.digest}
                  </pre>
                </div>
              )}
              {error.stack && (
                <div>
                  <strong className="text-xs">Stack Trace:</strong>
                  <pre className="mt-1 overflow-auto rounded bg-background p-2 text-xs text-red-500">
                    {error.stack}
                  </pre>
                </div>
              )}
            </div>
          </details>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={reset}
            className="rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Try Again
          </button>

          {isHydration ? (
            <button
              onClick={() => {
                // Force a hard reload to clear cache
                window.location.href = window.location.href;
              }}
              className="rounded-md border border-input bg-background px-6 py-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Clear Cache & Reload
            </button>
          ) : (
            <button
              onClick={() => router.push('/')}
              className="rounded-md border border-input bg-background px-6 py-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Go Home
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
