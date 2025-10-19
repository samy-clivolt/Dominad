'use client';

import { useEffect } from 'react';
import { logNextJSError } from '@/lib/logger';

/**
 * Next.js Global Error Page Component
 *
 * This component catches errors in the root layout and provides
 * a minimal error UI. It must include <html> and <body> tags
 * as it replaces the root layout when an error occurs.
 *
 * Features:
 * - Catches errors in root layout
 * - Logs critical errors with full context
 * - Provides minimal UI (since layout may be broken)
 * - Allows application reload
 *
 * Note: This only catches client-side errors in production.
 * In development, Next.js shows the error overlay instead.
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/error#global-error
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the critical error when the global error page mounts
    logNextJSError('Critical global error', error, {
      severity: 'critical',
      environment: 'client',
      pageRoute: typeof window !== 'undefined' ? window.location.pathname : undefined,
      userAgent: typeof window !== 'undefined' ? navigator.userAgent : undefined,
      digest: error.digest,
      errorCode: 'GLOBAL_ERROR',
      failedOperation: 'root-layout-render',
    });
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div
          style={{
            display: 'flex',
            minHeight: '100vh',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div style={{ maxWidth: '32rem', textAlign: 'center' }}>
            <div style={{ fontSize: '6rem', marginBottom: '1.5rem' }}>🚨</div>

            <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
              Critical Error
            </h1>

            <p
              style={{
                fontSize: '1.125rem',
                color: '#6b7280',
                marginBottom: '2rem',
                lineHeight: '1.75',
              }}
            >
              A critical error occurred that prevented the application from loading. Please reload
              the application or contact support if the problem persists.
            </p>

            {process.env.NODE_ENV === 'development' && (
              <details
                style={{
                  marginBottom: '2rem',
                  padding: '1.5rem',
                  backgroundColor: '#f3f4f6',
                  borderRadius: '0.5rem',
                  textAlign: 'left',
                }}
              >
                <summary style={{ cursor: 'pointer', fontWeight: '600' }}>
                  Error Details (Development Only)
                </summary>
                <div style={{ marginTop: '1rem' }}>
                  <strong style={{ fontSize: '0.875rem' }}>Message:</strong>
                  <pre
                    style={{
                      marginTop: '0.5rem',
                      padding: '0.5rem',
                      backgroundColor: '#fff',
                      borderRadius: '0.25rem',
                      fontSize: '0.75rem',
                      overflow: 'auto',
                    }}
                  >
                    {error.message}
                  </pre>

                  {error.digest && (
                    <>
                      <strong style={{ fontSize: '0.875rem', marginTop: '1rem', display: 'block' }}>
                        Digest:
                      </strong>
                      <pre
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.5rem',
                          backgroundColor: '#fff',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          overflow: 'auto',
                        }}
                      >
                        {error.digest}
                      </pre>
                    </>
                  )}

                  {error.stack && (
                    <>
                      <strong style={{ fontSize: '0.875rem', marginTop: '1rem', display: 'block' }}>
                        Stack Trace:
                      </strong>
                      <pre
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.5rem',
                          backgroundColor: '#fff',
                          borderRadius: '0.25rem',
                          fontSize: '0.75rem',
                          overflow: 'auto',
                          color: '#dc2626',
                        }}
                      >
                        {error.stack}
                      </pre>
                    </>
                  )}
                </div>
              </details>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={reset}
                style={{
                  padding: '0.75rem 1.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#fff',
                  backgroundColor: '#3b82f6',
                  border: 'none',
                  borderRadius: '0.375rem',
                  cursor: 'pointer',
                }}
              >
                Try Again
              </button>

              <button
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.href = '/';
                  }
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#1f2937',
                  backgroundColor: '#fff',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer',
                }}
              >
                Reload Application
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
