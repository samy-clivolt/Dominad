'use client';

import { useEffect, type ReactNode } from 'react';
import { setupGlobalErrorHandlers } from '@/lib/logger/global-error-handler';
import { setupConsoleInterceptor, restoreConsole } from '@/lib/logger/console-interceptor';
import { setupHydrationErrorDetection } from '@/lib/logger/hydration-error-detector';

/**
 * Props for ErrorBoundaryProvider component
 */
interface ErrorBoundaryProviderProps {
  /** Child components to render */
  children: ReactNode;
}

/**
 * ErrorBoundaryProvider component
 *
 * This component initializes global error handling infrastructure when mounted.
 * It sets up:
 * - Global error handlers for uncaught errors and unhandled promise rejections
 * - Console interceptors for logging console.error and console.warn
 * - Hydration error detection for Next.js-specific errors
 *
 * This is a client-side only component that should be placed at the root of your application.
 *
 * @example
 * // In app/layout.tsx
 * <ErrorBoundaryProvider>
 *   <YourAppComponents />
 * </ErrorBoundaryProvider>
 */
export function ErrorBoundaryProvider({ children }: ErrorBoundaryProviderProps) {
  useEffect(() => {
    // Setup all error handling infrastructure
    setupGlobalErrorHandlers();
    setupConsoleInterceptor();
    setupHydrationErrorDetection();

    // Cleanup function to restore console methods
    return () => {
      restoreConsole();
    };
  }, []); // Run only once on mount

  // This component doesn't render any UI, just sets up error handling
  return <>{children}</>;
}
