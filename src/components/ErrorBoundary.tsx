'use client';

import * as React from 'react';
import { logNextJSError, isHydrationError } from '@/lib/logger';
import { correlationIdStore } from '@/lib/logger/correlation';
import { sendErrorToServer } from '@/lib/logger/client-to-server-reporter';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error; reset: () => void }>;
  /** Optional error handler callback for additional error processing */
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary Component
 *
 * React error boundary that catches errors in the component tree,
 * logs them with full context, and displays a fallback UI.
 *
 * Features:
 * - Catches React component errors
 * - Logs errors with component stack trace
 * - Displays user-friendly error UI
 * - Provides retry mechanism
 * - Server-side compatible (browser check for logger)
 *
 * @example
 * ```tsx
 * <ErrorBoundary>
 *   <YourComponent />
 * </ErrorBoundary>
 * ```
 *
 * @example With custom fallback
 * ```tsx
 * <ErrorBoundary fallback={CustomErrorFallback}>
 *   <YourComponent />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Extract component tree from component stack
    const componentTree = errorInfo.componentStack
      ?.split('\n')
      .filter(line => line.trim())
      .map(line => line.trim());

    // Parse browser info (client-side only)
    const browserInfo =
      typeof window !== 'undefined' && navigator.userAgent
        ? parseBrowserInfo(navigator.userAgent)
        : undefined;

    // Get correlation ID from store (if available)
    const correlationId = correlationIdStore.get();

    // Check if this is a hydration error
    const isHydration = isHydrationError(error);

    // Log the error with enhanced Next.js context
    logNextJSError('React component error caught', error, {
      isHydrationError: isHydration,
      componentTree,
      environment: typeof window !== 'undefined' ? 'client' : 'server',
      pageRoute: typeof window !== 'undefined' ? window.location.pathname : undefined,
      userAgent: typeof window !== 'undefined' ? navigator.userAgent : undefined,
      browserInfo,
      correlationId,
      failedOperation: 'react-render',
    });

    // Send to server for terminal logging (client-side only)
    if (typeof window !== 'undefined') {
      sendErrorToServer({
        type: 'component-error',
        severity: isHydration ? 'warning' : 'error',
        message: error.message,
        stack: error.stack,
        context: {
          page: window.location.pathname,
          environment: 'client',
          browserInfo: browserInfo ? `${browserInfo.name} ${browserInfo.version}` : undefined,
          componentTree: componentTree?.join('\n'),
          correlationId,
          isHydrationError: isHydration ? 'true' : 'false',
        },
        timestamp: Date.now(),
      });
    }

    // Call optional error handler callback
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  reset = () => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return <FallbackComponent error={this.state.error} reset={this.reset} />;
      }

      // Default fallback UI
      return <DefaultErrorFallback error={this.state.error} reset={this.reset} />;
    }

    return this.props.children;
  }
}

/**
 * Parse browser information from user agent string
 */
function parseBrowserInfo(userAgent: string): { name: string; version: string } {
  const ua = userAgent.toLowerCase();

  if (ua.includes('chrome') && !ua.includes('edge')) {
    const match = ua.match(/chrome\/(\d+)/);
    return { name: 'Chrome', version: match ? match[1] : 'unknown' };
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    const match = ua.match(/version\/(\d+)/);
    return { name: 'Safari', version: match ? match[1] : 'unknown' };
  } else if (ua.includes('firefox')) {
    const match = ua.match(/firefox\/(\d+)/);
    return { name: 'Firefox', version: match ? match[1] : 'unknown' };
  } else if (ua.includes('edge')) {
    const match = ua.match(/edge\/(\d+)/);
    return { name: 'Edge', version: match ? match[1] : 'unknown' };
  }

  return { name: 'Unknown', version: 'unknown' };
}

/**
 * Default Error Fallback Component
 *
 * Displays a user-friendly error message with retry button
 * Shows different messages for hydration errors vs regular errors
 */
function DefaultErrorFallback({ error, reset }: { error: Error; reset: () => void }) {
  const isHydration = isHydrationError(error);
  const correlationId = correlationIdStore.get();

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-8">
      <div className="mx-auto max-w-md text-center">
        <div className="mb-4 text-6xl">{isHydration ? '💧' : '⚠️'}</div>
        <h2 className="mb-2 text-2xl font-bold">
          {isHydration ? 'Hydration Error' : 'Something went wrong'}
        </h2>
        <p className="mb-6 text-muted-foreground">
          {isHydration
            ? 'There was a mismatch between server and client rendering. This is usually caused by dynamic content or browser extensions. Try clearing your cache and reloading.'
            : 'We encountered an error while rendering this component. Please try again or contact support if the problem persists.'}
        </p>

        {process.env.NODE_ENV === 'development' && (
          <details className="mb-6 rounded-lg bg-muted p-4 text-left">
            <summary className="cursor-pointer font-semibold">Error Details (Development Only)</summary>
            <pre className="mt-2 overflow-auto text-xs">
              <code>{error.message}</code>
              {error.stack && <code className="mt-2 block text-red-500">{error.stack}</code>}
              {correlationId && (
                <code className="mt-2 block text-blue-500">Correlation ID: {correlationId}</code>
              )}
            </pre>
          </details>
        )}

        <div className="flex gap-2 justify-center">
          <button
            onClick={reset}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Try Again
          </button>
          {isHydration ? (
            <button
              onClick={() => {
                // Force a hard reload to clear cache
                if (typeof window !== 'undefined') {
                  window.location.href = window.location.href;
                }
              }}
              className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Clear Cache & Reload
            </button>
          ) : (
            <button
              onClick={() => window.location.reload()}
              className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Reload Page
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Hook to use error boundary programmatically
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const throwError = useErrorHandler();
 *
 *   const handleClick = () => {
 *     try {
 *       // risky operation
 *     } catch (error) {
 *       throwError(error);
 *     }
 *   };
 * }
 * ```
 */
export function useErrorHandler() {
  const [, setError] = React.useState<Error | null>(null);

  return React.useCallback((error: Error) => {
    setError(() => {
      throw error;
    });
  }, []);
}
