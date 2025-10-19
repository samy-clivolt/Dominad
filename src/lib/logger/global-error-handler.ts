import { logNextJSError } from '@/lib/logger';
import { sendErrorToServer } from '@/lib/logger/client-to-server-reporter';

/**
 * Track if global error handlers have been set up
 */
let isSetup = false;

/**
 * Track logged errors to prevent duplicate logging
 */
const loggedErrors = new Set<string>();

/**
 * Check if an error is a Next.js redirect error
 * Next.js uses redirect() in server actions which throws a special error to interrupt execution
 * These errors are intentional and should not be logged as unhandled rejections
 *
 * @param reason - The rejection reason from a promise rejection
 * @returns True if the error is a NEXT_REDIRECT error
 */
function isNextRedirectError(reason: unknown): boolean {
  // Check if it's an Error object with message containing NEXT_REDIRECT
  if (reason instanceof Error && reason.message.includes('NEXT_REDIRECT')) {
    return true;
  }

  // Check if it's an object with a digest property containing NEXT_REDIRECT
  if (
    reason &&
    typeof reason === 'object' &&
    'digest' in reason &&
    typeof reason.digest === 'string' &&
    reason.digest.includes('NEXT_REDIRECT')
  ) {
    return true;
  }

  // Check if it's a string containing NEXT_REDIRECT
  if (typeof reason === 'string' && reason.includes('NEXT_REDIRECT')) {
    return true;
  }

  return false;
}

/**
 * Generate a unique key for an error to track duplicates
 * @param error - Error object or message
 * @returns Unique identifier for the error
 */
function getErrorKey(error: Error | string): string {
  if (error instanceof Error) {
    return `${error.name}:${error.message}:${error.stack?.split('\n')[0] || ''}`;
  }
  return String(error);
}

/**
 * Parse browser information from user agent string
 * @param userAgent - User agent string
 * @returns Browser name and version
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
 * Setup global error handlers for window.onerror and window.onunhandledrejection
 * This captures uncaught JavaScript errors and unhandled promise rejections
 *
 * @example
 * // Call this once when the app initializes on the client
 * setupGlobalErrorHandlers();
 */
export function setupGlobalErrorHandlers(): void {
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
   * Handler for uncaught JavaScript errors
   * Captures: throw new Error(), syntax errors, reference errors, etc.
   */
  window.onerror = (
    message: string | Event,
    source?: string,
    lineno?: number,
    colno?: number,
    error?: Error
  ): boolean => {
    // Create Error object if not provided
    const errorObj = error || new Error(typeof message === 'string' ? message : 'Unknown error');

    // Generate error key to prevent duplicates
    const errorKey = getErrorKey(errorObj);

    // Skip if already logged
    if (loggedErrors.has(errorKey)) {
      return false; // Don't prevent default error handling
    }

    loggedErrors.add(errorKey);

    // Log the error with full context
    const browserInfo = parseBrowserInfo(navigator.userAgent);
    logNextJSError('Uncaught error', errorObj, {
      environment: 'client',
      pageRoute: window.location.pathname,
      userAgent: navigator.userAgent,
      browserInfo,
      errorCode: 'UNCAUGHT_ERROR',
      failedOperation: 'global error handler',
      // Add error location information
      ...(source && { errorSource: source }),
      ...(lineno && { errorLine: lineno }),
      ...(colno && { errorColumn: colno }),
    });

    // Send to server for terminal logging
    sendErrorToServer({
      type: 'uncaught-error',
      severity: 'error',
      message: errorObj.message,
      stack: errorObj.stack,
      context: {
        page: window.location.pathname,
        environment: 'client',
        browserInfo: `${browserInfo.name} ${browserInfo.version}`,
        ...(source && { errorSource: source }),
        ...(lineno && { errorLine: String(lineno) }),
        ...(colno && { errorColumn: String(colno) }),
      },
      timestamp: Date.now(),
    });

    // Return false to allow default error handling (shows in console)
    return false;
  };

  /**
   * Handler for unhandled promise rejections
   * Captures: Promise.reject(), async errors without .catch()
   */
  window.onunhandledrejection = (event: PromiseRejectionEvent): boolean => {
    const reason = event.reason;

    // Filter out Next.js redirect errors - these are intentional control flow
    if (isNextRedirectError(reason)) {
      return true; // Prevent default handling for redirect errors
    }

    // Convert reason to Error object
    let errorObj: Error;
    if (reason instanceof Error) {
      errorObj = reason;
    } else if (typeof reason === 'string') {
      errorObj = new Error(reason);
    } else {
      errorObj = new Error(JSON.stringify(reason) || 'Unknown rejection reason');
    }

    // Generate error key to prevent duplicates
    const errorKey = getErrorKey(errorObj);

    // Skip if already logged
    if (loggedErrors.has(errorKey)) {
      return false;
    }

    loggedErrors.add(errorKey);

    // Log the unhandled rejection with critical severity
    const browserInfo = parseBrowserInfo(navigator.userAgent);
    logNextJSError('Unhandled promise rejection', errorObj, {
      severity: 'critical',
      environment: 'client',
      pageRoute: window.location.pathname,
      userAgent: navigator.userAgent,
      browserInfo,
      errorCode: 'UNHANDLED_REJECTION',
      failedOperation: 'promise rejection handler',
      // Add promise information if available
      promiseRejected: true,
    });

    // Send to server for terminal logging
    sendErrorToServer({
      type: 'unhandled-rejection',
      severity: 'critical',
      message: errorObj.message,
      stack: errorObj.stack,
      context: {
        page: window.location.pathname,
        environment: 'client',
        browserInfo: `${browserInfo.name} ${browserInfo.version}`,
        promiseRejected: 'true',
      },
      timestamp: Date.now(),
    });

    // Return false to allow default error handling
    return false;
  };

  // Clear logged errors periodically to prevent memory leaks
  // and allow re-logging of recurring errors
  setInterval(
    () => {
      loggedErrors.clear();
    },
    5 * 60 * 1000
  ); // Clear every 5 minutes

  // Note: Cleanup function not returned as this is intended to run for app lifetime
  // To cleanup manually if needed:
  // window.onerror = null;
  // window.onunhandledrejection = null;
  // clearInterval(...);
  // isSetup = false;
  // loggedErrors.clear();
}
