/**
 * Database Logger Utilities
 *
 * This module provides logging utilities for database operations.
 * It's designed to be integrated with your database client in the future.
 *
 * TODO: Connect these utilities to your actual database operations
 */

import { createChildLogger } from '@/lib/logger';

// Create database logger
const dbLogger = createChildLogger({ component: 'database' });

/**
 * Log a database query execution
 *
 * @param query - The SQL query or operation name
 * @param params - Query parameters (will be sanitized)
 * @param duration - Query execution duration in milliseconds
 *
 * @example
 * const startTime = Date.now();
 * // Execute query...
 * logQuery('SELECT * FROM competitors WHERE id = ?', [competitorId], Date.now() - startTime);
 *
 * TODO: Integrate this with your database client's query execution
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function logQuery(query: string, params: any[], duration: number): void {
  dbLogger.debug('Database query executed', {
    query,
    params: sanitizeQueryParams(params),
    duration,
    operationType: getOperationType(query),
  });
}

/**
 * Log a database query error
 *
 * @param query - The SQL query or operation name
 * @param params - Query parameters (will be sanitized)
 * @param error - The error that occurred
 *
 * @example
 * try {
 *   // Execute query...
 * } catch (error) {
 *   logQueryError('SELECT * FROM competitors WHERE id = ?', [competitorId], error);
 *   throw error;
 * }
 *
 * TODO: Integrate this with your database client's error handling
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function logQueryError(query: string, params: any[], error: Error | unknown): void {
  dbLogger.error('Database query failed', {
    query,
    params: sanitizeQueryParams(params),
    error,
    errorMessage: error instanceof Error ? error.message : 'Unknown error',
    operationType: getOperationType(query),
    failedOperation: 'database-query',
  });
}

/**
 * Log a database transaction
 *
 * @param operation - Description of the transaction operation
 * @param tables - Array of table names involved in the transaction
 *
 * @example
 * logTransaction('Update competitor and create report', ['competitors', 'reports']);
 *
 * TODO: Integrate this with your database client's transaction handling
 */
export function logTransaction(operation: string, tables: string[]): void {
  dbLogger.info('Database transaction started', {
    operation,
    tables,
    tableCount: tables.length,
  });
}

/**
 * Log a database connection event
 *
 * @param event - Connection event type (connect, disconnect, error)
 * @param details - Additional details about the connection
 *
 * @example
 * logConnection('connect', { database: 'ad_scout', pool: 'main' });
 *
 * TODO: Integrate this with your database client's connection management
 */
export function logConnection(
  event: 'connect' | 'disconnect' | 'error',
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  details?: Record<string, any>
): void {
  if (event === 'error') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const errorDetails = details as any;
    dbLogger.error('Database connection error', {
      error: errorDetails?.error,
      errorMessage: errorDetails?.error instanceof Error ? errorDetails.error.message : 'Unknown error',
      ...details,
    });
  } else {
    dbLogger.info(`Database ${event}ion`, details);
  }
}

/**
 * Sanitize query parameters to remove sensitive data
 *
 * @param params - Query parameters to sanitize
 * @returns Sanitized parameters
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sanitizeQueryParams(params: any[]): any[] {
  return params.map((param) => {
    if (typeof param === 'string') {
      // Redact potential sensitive strings
      if (param.toLowerCase().includes('password') || param.toLowerCase().includes('token')) {
        return '[REDACTED]';
      }
    }
    return param;
  });
}

/**
 * Extract operation type from query string
 *
 * @param query - SQL query string
 * @returns Operation type (SELECT, INSERT, UPDATE, DELETE, etc.)
 */
function getOperationType(query: string): string {
  const trimmed = query.trim().toUpperCase();
  const firstWord = trimmed.split(/\s+/)[0];
  return firstWord || 'UNKNOWN';
}

/**
 * Export the database logger for direct use
 *
 * @example
 * import { dbLogger } from '@/lib/db/logger';
 * dbLogger.info('Custom database operation');
 */
export { dbLogger };
