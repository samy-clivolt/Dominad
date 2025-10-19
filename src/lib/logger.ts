import pino from 'pino';
import type { Logger as PinoLogger } from 'pino';
import { correlationIdStore } from './logger/correlation';
import type { LogContext, ErrorContext } from './logger/types';
import { formatDevLog } from './logger/dev-formatter';

/**
 * Sanitize headers to remove sensitive information
 * @param headers - Headers object to sanitize
 * @returns Sanitized headers object
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sanitizeHeaders(headers: Record<string, any>): Record<string, any> {
  const sanitized = { ...headers };
  const sensitiveHeaders = ['authorization', 'cookie', 'api-key', 'x-api-key', 'apikey'];

  for (const key of Object.keys(sanitized)) {
    if (sensitiveHeaders.includes(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
    }
  }

  return sanitized;
}

/**
 * Sanitize request/response body to remove sensitive information
 * @param body - Body object to sanitize
 * @returns Sanitized body object
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sanitizeBody(body: any): any {
  if (!body || typeof body !== 'object') return body;

  const sanitized = Array.isArray(body) ? [...body] : { ...body };
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key', 'accessToken', 'refreshToken'];

  for (const key of Object.keys(sanitized)) {
    if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeBody(sanitized[key]);
    }
  }

  return sanitized;
}

/**
 * Sanitize URL to remove sensitive query parameters
 * @param url - URL string to sanitize
 * @returns Sanitized URL string
 */
export function sanitizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const sensitiveParams = ['token', 'api_key', 'apikey', 'password', 'secret', 'key'];

    for (const param of sensitiveParams) {
      if (urlObj.searchParams.has(param)) {
        urlObj.searchParams.set(param, '[REDACTED]');
      }
    }

    return urlObj.toString();
  } catch {
    return url;
  }
}

/**
 * Enrich log context with correlation ID from AsyncLocalStorage
 * @param context - Log context to enrich
 * @returns Enriched context with correlation ID
 */
export function enrichContextWithCorrelationId(context?: LogContext): LogContext {
  const correlationId = correlationIdStore.get();
  return {
    ...context,
    ...(correlationId && { correlationId }),
    environment: process.env.NODE_ENV || 'development',
  };
}

/**
 * Create Pino logger instance with appropriate configuration
 * Supports both JSON and development-friendly formats
 */
function createPinoLogger(): PinoLogger {
  const logLevel = process.env.LOG_LEVEL || 'info';
  const logFormat = process.env.LOG_FORMAT || 'json';
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Use dev formatter in development unless explicitly set to json
  const useDevFormat = isDevelopment && logFormat === 'dev';

  // Base configuration
  const config: pino.LoggerOptions = {
    level: logLevel,
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label: string) => {
        return { level: label };
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      bindings: (bindings: any) => {
        // Minimize bindings in dev format
        if (useDevFormat) {
          return {};
        }
        return {
          pid: bindings.pid,
          hostname: bindings.hostname,
        };
      },
    },
    serializers: {
      error: pino.stdSerializers.err,
    },
  };

  // If in development and using dev format, wrap with custom formatter
  if (useDevFormat && typeof window === 'undefined') {
    // Create a custom write stream that formats the logs (server-side only)
    const stream = {
      write: (chunk: string) => {
        try {
          const log = JSON.parse(chunk);
          const formatted = formatDevLog(log, {
            useColor: process.env.NO_COLOR !== '1',
            showTimestamp: true,
            showCorrelationId: process.env.LOG_SHOW_CORRELATION === 'true',
            groupSimilarLogs: process.env.LOG_GROUP_REQUESTS !== 'false',
            maxMessageLength: 120,
          });

          if (formatted) {
            console.log(formatted);
          }
        } catch {
          // Fall back to console.log if parsing fails
          console.log(chunk);
        }
      }
    };

    return pino(config, stream);
  }

  // Default JSON format
  return pino(config);
}

// Create the logger instance
const pinoLogger = createPinoLogger();

/**
 * Logger class with structured logging methods
 */
class Logger {
  private logger: PinoLogger;

  constructor(logger: PinoLogger) {
    this.logger = logger;
  }

  /**
   * Log debug message with context
   * @param message - Debug message
   * @param context - Optional log context
   *
   * @example
   * logger.debug('User validation started', { userId: '123' });
   */
  debug(message: string, context?: LogContext): void {
    const enrichedContext = enrichContextWithCorrelationId(context);
    this.logger.debug(enrichedContext, message);
  }

  /**
   * Log info message with context
   * @param message - Info message
   * @param context - Optional log context
   *
   * @example
   * logger.info('Workflow started', { workflowName: 'competitor-analysis' });
   */
  info(message: string, context?: LogContext): void {
    const enrichedContext = enrichContextWithCorrelationId(context);
    this.logger.info(enrichedContext, message);
  }

  /**
   * Log warning message with context
   * @param message - Warning message
   * @param context - Optional log context
   *
   * @example
   * logger.warn('API rate limit approaching', { remainingRequests: 10 });
   */
  warn(message: string, context?: LogContext): void {
    const enrichedContext = enrichContextWithCorrelationId(context);
    this.logger.warn(enrichedContext, message);
  }

  /**
   * Log error message with context
   * @param message - Error message
   * @param context - Error context with error details
   *
   * @example
   * logger.error('Failed to process workflow', {
   *   error: new Error('Database connection failed'),
   *   errorMessage: 'Database connection failed',
   *   failedOperation: 'workflow-execution'
   * });
   */
  error(message: string, context?: ErrorContext): void {
    const enrichedContext = enrichContextWithCorrelationId(context);

    // Extract error details if error object is provided
    if (context?.error) {
      const error = context.error;
      if (error instanceof Error) {
        enrichedContext.errorMessage = error.message;
        enrichedContext.errorStack = error.stack;
        enrichedContext.errorName = error.name;
      }
    }

    this.logger.error(enrichedContext, message);
  }

  /**
   * Create a child logger with persistent context
   * @param context - Context to bind to child logger
   * @returns Child logger instance
   *
   * @example
   * const agentLogger = logger.child({ agentName: 'sample_agent' });
   * agentLogger.info('Agent started'); // Will include agentName in all logs
   */
  child(context: LogContext): Logger {
    const enrichedContext = enrichContextWithCorrelationId(context);
    const childLogger = this.logger.child(enrichedContext);
    return new Logger(childLogger);
  }
}

/**
 * Create a child logger with persistent context
 * @param context - Context to bind to child logger
 * @returns Child logger instance
 *
 * @example
 * const agentLogger = createChildLogger({ agentName: 'sample_agent' });
 * agentLogger.info('Agent started');
 */
export function createChildLogger(context: LogContext): Logger {
  return logger.child(context);
}

/**
 * Default logger instance
 * Import and use this throughout your application
 *
 * @example
 * import { logger } from '@/lib/logger';
 *
 * logger.info('Application started');
 * logger.error('Failed to connect', { error: new Error('Connection refused') });
 */
export const logger = new Logger(pinoLogger);

/**
 * Classify error severity based on error type and characteristics
 * @param error - Error object to classify
 * @returns Severity level: 'critical', 'error', or 'warning'
 *
 * @example
 * const severity = classifyErrorSeverity(new TypeError('Cannot read property'));
 * // Returns: 'error'
 */
export function classifyErrorSeverity(error: Error): 'critical' | 'error' | 'warning' {
  const errorMessage = error.message?.toLowerCase() || '';
  const errorName = error.name?.toLowerCase() || '';

  // Critical errors - system failures, unhandled rejections
  if (
    errorName.includes('unhandledrejection') ||
    errorName.includes('syntaxerror') ||
    errorName.includes('referenceerror') ||
    errorMessage.includes('out of memory') ||
    errorMessage.includes('maximum call stack')
  ) {
    return 'critical';
  }

  // Warnings - validation errors, deprecations
  if (
    errorMessage.includes('deprecated') ||
    errorMessage.includes('validation') ||
    errorMessage.includes('invalid input') ||
    errorName.includes('validationerror')
  ) {
    return 'warning';
  }

  // Default to error level
  return 'error';
}

/**
 * Check if an error is a Next.js hydration error
 * @param error - Error object to check
 * @returns True if error is related to hydration
 *
 * @example
 * const isHydration = isHydrationError(error);
 * if (isHydration) {
 *   logger.warn('Hydration mismatch detected');
 * }
 */
export function isHydrationError(error: Error): boolean {
  const errorMessage = error.message?.toLowerCase() || '';

  return (
    errorMessage.includes('hydration') ||
    errorMessage.includes('text content does not match') ||
    errorMessage.includes('hydration failed') ||
    errorMessage.includes('server html') ||
    errorMessage.includes('did not match')
  );
}

/**
 * Extract hydration error details from error message
 * @param error - Error object to parse
 * @returns Hydration details with expected and received content, or null
 *
 * @example
 * const details = extractHydrationDetails(error);
 * if (details) {
 *   console.log(`Expected: ${details.expected}, Got: ${details.received}`);
 * }
 */
export function extractHydrationDetails(
  error: Error
): { expected: string; received: string } | null {
  if (!isHydrationError(error)) {
    return null;
  }

  const message = error.message;

  // Try to extract expected vs received from common hydration error patterns
  const patterns = [
    /expected.*?"([^"]+)".*?received.*?"([^"]+)"/i,
    /expected.*?`([^`]+)`.*?received.*?`([^`]+)`/i,
    /server.*?"([^"]+)".*?client.*?"([^"]+)"/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return {
        expected: match[1],
        received: match[2],
      };
    }
  }

  // Generic fallback
  return {
    expected: 'server-rendered content',
    received: 'client-rendered content',
  };
}

/**
 * Log Next.js-specific errors with enhanced context
 * @param message - Error message
 * @param error - Error object
 * @param context - Additional Next.js error context
 *
 * @example
 * logNextJSError('Page render failed', error, {
 *   pageRoute: '/dashboard',
 *   environment: 'client',
 * });
 */
export function logNextJSError(
  message: string,
  error: Error,
  context?: Partial<import('./logger/types').NextJSErrorContext>
): void {
  const severity = context?.severity || classifyErrorSeverity(error);
  const isHydration = context?.isHydrationError ?? isHydrationError(error);
  const hydrationDetails = isHydration ? extractHydrationDetails(error) : undefined;

  // Build enriched context
  const enrichedContext: import('./logger/types').NextJSErrorContext = {
    error,
    errorMessage: error.message,
    errorStack: error.stack,
    severity,
    isHydrationError: isHydration,
    hydrationDetails: hydrationDetails || context?.hydrationDetails,
    environment: context?.environment || (typeof window !== 'undefined' ? 'client' : 'server'),
    ...context,
  };

  // Log with appropriate severity level
  if (severity === 'critical') {
    logger.error(message, enrichedContext);
  } else if (severity === 'warning') {
    logger.warn(message, enrichedContext as unknown as LogContext);
  } else {
    logger.error(message, enrichedContext);
  }
}

// Export types for convenience
export type { LogContext, ErrorContext, CompetitorContext, FormContext, NextJSErrorContext } from './logger/types';
