import { logNextJSError } from '@/lib/logger';
import { sendErrorToServer } from '@/lib/logger/client-to-server-reporter';

/**
 * Track if hydration error detection has been set up
 * to prevent duplicate initialization
 */
let isSetup = false;

/**
 * Track logged hydration errors to prevent duplicate logging
 */
const loggedErrors = new Set<string>();

/**
 * Generate a unique key for an error to track duplicates
 * @param error - Error object
 * @returns Unique identifier for the error
 */
function getErrorKey(error: Error): string {
  return `${error.name}:${error.message}:${error.stack?.split('\n')[0] || ''}`;
}

/**
 * Setup hydration error detection for Next.js
 * This function sets up error event listeners to detect and log
 * hydration mismatches between server and client rendering
 *
 * @example
 * // Call this once when the app initializes on the client
 * setupHydrationErrorDetection();
 */
export function setupHydrationErrorDetection(): void {
  // Only run on client-side
  if (typeof window === 'undefined') {
    return;
  }

  // Prevent duplicate setup
  if (isSetup) {
    return;
  }

  isSetup = true;

  /**
   * Handler for error events that may include hydration errors
   */
  const errorHandler = (event: ErrorEvent) => {
    const error = event.error;

    // Skip if not an Error object
    if (!(error instanceof Error)) {
      return;
    }

    // Check for hydration errors
    const errorMessage = error.message?.toLowerCase() || '';
    const isHydrationError =
      errorMessage.includes('hydration') ||
      errorMessage.includes('text content does not match') ||
      errorMessage.includes('hydration failed') ||
      errorMessage.includes('server html') ||
      errorMessage.includes('did not match');

    if (!isHydrationError) {
      return;
    }

    // Prevent duplicate logging of the same error
    const errorKey = getErrorKey(error);
    if (loggedErrors.has(errorKey)) {
      return;
    }
    loggedErrors.add(errorKey);

    // Log the hydration error with full context
    const browserInfo = parseBrowserInfo(navigator.userAgent);
    logNextJSError('Hydration error detected', error, {
      isHydrationError: true,
      environment: 'client',
      pageRoute: window.location.pathname,
      userAgent: navigator.userAgent,
      severity: 'warning', // Hydration errors are typically warnings, not critical
      browserInfo,
    });

    // Send to server for terminal logging
    sendErrorToServer({
      type: 'hydration-error',
      severity: 'warning',
      message: error.message,
      stack: error.stack,
      context: {
        page: window.location.pathname,
        environment: 'client',
        browserInfo: `${browserInfo.name} ${browserInfo.version}`,
        isHydrationError: 'true',
      },
      timestamp: Date.now(),
    });
  };

  /**
   * Handler for unhandled rejection events that may be hydration-related
   */
  const rejectionHandler = (event: PromiseRejectionEvent) => {
    const reason = event.reason;

    // Check if the rejection reason is a hydration error
    if (reason instanceof Error) {
      const errorMessage = reason.message?.toLowerCase() || '';
      const isHydrationError =
        errorMessage.includes('hydration') ||
        errorMessage.includes('text content does not match') ||
        errorMessage.includes('hydration failed');

      if (isHydrationError) {
        const errorKey = getErrorKey(reason);
        if (!loggedErrors.has(errorKey)) {
          loggedErrors.add(errorKey);

          const browserInfo = parseBrowserInfo(navigator.userAgent);
          logNextJSError('Hydration error in promise', reason, {
            isHydrationError: true,
            environment: 'client',
            pageRoute: window.location.pathname,
            userAgent: navigator.userAgent,
            severity: 'warning',
            browserInfo,
          });

          // Send to server for terminal logging
          sendErrorToServer({
            type: 'hydration-error',
            severity: 'warning',
            message: reason.message,
            stack: reason.stack,
            context: {
              page: window.location.pathname,
              environment: 'client',
              browserInfo: `${browserInfo.name} ${browserInfo.version}`,
              isHydrationError: 'true',
              source: 'promise-rejection',
            },
            timestamp: Date.now(),
          });
        }
      }
    }
  };

  // Add event listeners
  window.addEventListener('error', errorHandler);
  window.addEventListener('unhandledrejection', rejectionHandler);

  // Note: Cleanup function not returned as this is intended to run for app lifetime
  // To cleanup manually if needed:
  // window.removeEventListener('error', errorHandler);
  // window.removeEventListener('unhandledrejection', rejectionHandler);
  // isSetup = false;
  // loggedErrors.clear();
}

/**
 * Parse browser information from user agent string
 * @param userAgent - User agent string
 * @returns Browser name and version
 */
function parseBrowserInfo(userAgent: string): { name: string; version: string } {
  // Simple browser detection (can be enhanced with a library like ua-parser-js)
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
