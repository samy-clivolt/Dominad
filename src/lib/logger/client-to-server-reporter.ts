/**
 * Client-to-Server Error Reporter
 *
 * Sends client-side errors to the server API route for centralized logging
 * in the development server console.
 *
 * Features:
 * - Only runs in development mode
 * - Batches errors to reduce HTTP overhead
 * - Includes retry logic for failed requests
 * - Silently fails to prevent cascading errors
 */

// Error payload structure sent to the server
export interface ClientErrorPayload {
  type: 'console-error' | 'console-warn' | 'hydration-error' | 'component-error' | 'uncaught-error' | 'unhandled-rejection';
  severity: 'error' | 'warning' | 'critical';
  message: string;
  stack?: string;
  context?: {
    page?: string;
    componentTree?: string;
    browserInfo?: string;
    correlationId?: string;
    environment?: string;
    [key: string]: unknown;
  };
  timestamp: number;
  args?: unknown[];
}

// Queue for batching errors
let errorQueue: ClientErrorPayload[] = [];
let flushTimeout: NodeJS.Timeout | null = null;
let isProcessing = false;

// Configuration
const BATCH_FLUSH_DELAY_MS = 100;
const BATCH_SIZE_LIMIT = 10;
const MAX_RETRY_ATTEMPTS = 1;
const RETRY_DELAY_MS = 500;

/**
 * Sends an error payload to the server for logging
 * @param errorPayload - The error details to send
 */
export function sendErrorToServer(errorPayload: ClientErrorPayload): void {
  // Only run on client side
  if (typeof window === 'undefined') {
    return;
  }

  // Only run in development mode
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  // Add to queue
  errorQueue.push(errorPayload);

  // Flush immediately if batch size limit is reached
  if (errorQueue.length >= BATCH_SIZE_LIMIT) {
    flushErrorQueue();
  } else {
    // Schedule a flush if not already scheduled
    if (!flushTimeout) {
      flushTimeout = setTimeout(() => {
        flushErrorQueue();
      }, BATCH_FLUSH_DELAY_MS);
    }
  }
}

/**
 * Flushes the error queue by sending all batched errors to the server
 */
async function flushErrorQueue(): Promise<void> {
  // Clear the timeout
  if (flushTimeout) {
    clearTimeout(flushTimeout);
    flushTimeout = null;
  }

  // Check if already processing or queue is empty
  if (isProcessing || errorQueue.length === 0) {
    return;
  }

  // Mark as processing
  isProcessing = true;

  // Get all errors from queue
  const errors = [...errorQueue];
  errorQueue = [];

  try {
    await sendErrorsWithRetry(errors, MAX_RETRY_ATTEMPTS);
  } catch {
    // Silently fail - don't log errors about logging
    // This prevents infinite error loops
  } finally {
    isProcessing = false;
  }
}

/**
 * Sends errors to the server with retry logic
 * @param errors - Array of error payloads to send
 * @param retriesLeft - Number of retry attempts remaining
 */
async function sendErrorsWithRetry(
  errors: ClientErrorPayload[],
  retriesLeft: number
): Promise<void> {
  try {
    const response = await fetch('/api/log-client-error', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ errors }),
    });

    // Don't throw on non-200 responses, just let it fail silently
    if (!response.ok && retriesLeft > 0) {
      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return sendErrorsWithRetry(errors, retriesLeft - 1);
    }
  } catch (error) {
    // Network error occurred
    if (retriesLeft > 0) {
      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return sendErrorsWithRetry(errors, retriesLeft - 1);
    }
    // If no retries left, just let it fail silently
    throw error;
  }
}

/**
 * Immediately flushes any pending errors in the queue
 * Useful for ensuring errors are sent before page unload
 */
export function flushPendingErrors(): void {
  if (errorQueue.length > 0) {
    flushErrorQueue();
  }
}

// Flush pending errors on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    // Use synchronous XHR for beforeunload to ensure errors are sent
    if (errorQueue.length > 0 && process.env.NODE_ENV === 'development') {
      const errors = [...errorQueue];
      errorQueue = [];

      try {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/log-client-error', false); // Synchronous
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(JSON.stringify({ errors }));
      } catch {
        // Silently fail
      }
    }
  });
}
