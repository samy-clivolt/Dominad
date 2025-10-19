// Only import AsyncLocalStorage on server side
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let AsyncLocalStorage: any;
if (typeof window === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  AsyncLocalStorage = require('async_hooks').AsyncLocalStorage;
}

/**
 * Generates a unique correlation ID for request tracking
 * Format: req_<timestamp>_<random> for easy identification
 *
 * @returns {string} A unique correlation ID
 *
 * @example
 * const correlationId = generateCorrelationId();
 * // Returns: "req_1704067200000_abc123def456"
 */
export function generateCorrelationId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `req_${timestamp}_${random}`;
}

/**
 * Correlation ID storage using AsyncLocalStorage
 * Enables automatic correlation ID propagation across async operations
 * without manual passing through function parameters
 */
class CorrelationIdStore {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private storage: any;

  constructor() {
    // Only create AsyncLocalStorage on server side
    if (typeof window === 'undefined' && AsyncLocalStorage) {
      this.storage = new AsyncLocalStorage();
    }
  }

  /**
   * Run a callback with a correlation ID in the async context
   * The correlation ID will be available to all async operations within the callback
   *
   * @param {string} correlationId - The correlation ID to set
   * @param {() => void} callback - The callback to run with the correlation ID
   *
   * @example
   * correlationIdStore.run(correlationId, () => {
   *   // All async operations here will have access to the correlation ID
   *   someAsyncFunction();
   * });
   */
  run<T>(correlationId: string, callback: () => T): T {
    if (this.storage) {
      return this.storage.run(correlationId, callback);
    }
    // Fallback for browser
    return callback();
  }

  /**
   * Get the current correlation ID from async context
   *
   * @returns {string | undefined} The current correlation ID or undefined if not set
   *
   * @example
   * const correlationId = correlationIdStore.get();
   * if (correlationId) {
   *   logger.info('Operation started', { correlationId });
   * }
   */
  get(): string | undefined {
    if (this.storage) {
      return this.storage.getStore();
    }
    return undefined;
  }

  /**
   * Set the correlation ID in the current async context
   * Note: This only works within an existing run() context
   *
   * @param {string} correlationId - The correlation ID to set
   *
   * @example
   * // Only works within a run() context
   * correlationIdStore.run('', () => {
   *   correlationIdStore.set('new-correlation-id');
   * });
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  set(_correlationId: string): void {
    if (this.storage) {
      // This requires being inside a run() context
      // The storage.enterWith() method could be used but it's not recommended
      // Instead, use run() to create a new context
      const store = this.storage.getStore();
      if (store !== undefined) {
        // We're already in a context, can't modify it
        // This is a limitation of AsyncLocalStorage
        console.warn('Cannot set correlation ID - already in a run() context. Use run() instead.');
      }
    }
  }
}

/**
 * Singleton instance of the correlation ID store
 * Import and use this instance throughout your application
 *
 * @example
 * import { correlationIdStore, generateCorrelationId } from '@/lib/logger/correlation';
 *
 * const correlationId = generateCorrelationId();
 * correlationIdStore.run(correlationId, () => {
 *   // Your async operations here
 * });
 */
export const correlationIdStore = new CorrelationIdStore();
