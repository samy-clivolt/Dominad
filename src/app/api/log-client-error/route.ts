import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { parseRequestBody, withErrorHandling, ValidationError } from '@/lib/api-error-handler';
import type { ClientErrorPayload } from '@/lib/logger/client-to-server-reporter';

// Rate limiting state
const requestCounts = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 1000; // 1 second
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 requests per second

/**
 * Check if request exceeds rate limit
 * @param identifier - Unique identifier for rate limiting (e.g., IP address)
 * @returns True if rate limit exceeded
 */
function isRateLimited(identifier: string): boolean {
  const now = Date.now();
  const record = requestCounts.get(identifier);

  if (!record || now > record.resetTime) {
    // New window, reset counter
    requestCounts.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
    return false;
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  record.count += 1;
  return false;
}

/**
 * Get error type emoji/prefix
 */
function getErrorPrefix(type: ClientErrorPayload['type']): string {
  switch (type) {
    case 'hydration-error':
      return '💧 [HYDRATION ERROR]';
    case 'console-warn':
      return '⚠️  [REACT WARNING]';
    case 'console-error':
      return '🔴 [CONSOLE ERROR]';
    case 'component-error':
      return '🚨 [COMPONENT ERROR]';
    case 'uncaught-error':
      return '❌ [UNCAUGHT ERROR]';
    case 'unhandled-rejection':
      return '⛔ [UNHANDLED REJECTION]';
    default:
      return '🔴 [ERROR]';
  }
}

/**
 * Format timestamp for display
 */
function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Format simple timestamp as HH:MM:SS
 */
function formatSimpleTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Get simple error type label without emoji
 */
function getSimpleErrorType(type: ClientErrorPayload['type']): string {
  switch (type) {
    case 'hydration-error':
      return 'HYDRATION';
    case 'console-warn':
      return 'WARNING';
    case 'console-error':
      return 'CONSOLE';
    case 'component-error':
      return 'COMPONENT';
    case 'uncaught-error':
      return 'UNCAUGHT';
    case 'unhandled-rejection':
      return 'REJECTION';
    default:
      return 'ERROR';
  }
}

/**
 * Format error for terminal output - simple or detailed based on LOG_FORMAT
 */
function formatErrorForTerminal(error: ClientErrorPayload): string {
  const useSimpleFormat = process.env.LOG_FORMAT === 'dev';

  if (useSimpleFormat) {
    // Simple one-line format for development
    const time = formatSimpleTime(error.timestamp);
    const type = getSimpleErrorType(error.type);
    const page = error.context?.page ? ` at ${error.context.page}` : '';

    // Main error line
    let output = `[${time}] [CLIENT-${type}] ${error.message}${page}`;

    // Add first line of stack trace if available (for critical errors only)
    if (error.severity === 'critical' && error.stack) {
      const firstStackLine = error.stack.split('\n')[0];
      if (firstStackLine && !firstStackLine.includes(error.message)) {
        output += `\n  ↳ ${firstStackLine.trim()}`;
      }
    }

    return output;
  }

  // Original detailed format with ASCII boxes
  const prefix = getErrorPrefix(error.type);
  const timestamp = formatTimestamp(error.timestamp);
  const lines: string[] = [];

  // Top border
  lines.push('┌─────────────────────────────────────────────────────────────');
  lines.push(`│ ${prefix} ${timestamp}`);
  lines.push('├─────────────────────────────────────────────────────────────');

  // Message
  lines.push(`│ Message: ${error.message}`);

  // Context information
  if (error.context) {
    if (error.context.page) {
      lines.push(`│ Page: ${error.context.page}`);
    }
    if (error.context.browserInfo) {
      lines.push(`│ Browser: ${error.context.browserInfo}`);
    }
    if (error.context.correlationId) {
      lines.push(`│ Correlation ID: ${error.context.correlationId}`);
    }
  }

  // Component tree for React errors
  if (error.context?.componentTree) {
    lines.push('│');
    lines.push('│ Component Tree:');
    const treeLines = error.context.componentTree.split('\n');
    treeLines.forEach((line) => {
      lines.push(`│   ${line}`);
    });
  }

  // Stack trace
  if (error.stack) {
    lines.push('│');
    lines.push('│ Stack Trace:');
    const stackLines = error.stack.split('\n').slice(0, 10); // Limit to 10 lines
    stackLines.forEach((line) => {
      lines.push(`│   ${line.trim()}`);
    });
  }

  // Additional context
  if (error.context && Object.keys(error.context).length > 0) {
    const displayedKeys = ['page', 'browserInfo', 'correlationId', 'componentTree'];
    const additionalContext = Object.entries(error.context).filter(
      ([key]) => !displayedKeys.includes(key)
    );

    if (additionalContext.length > 0) {
      lines.push('│');
      lines.push('│ Additional Context:');
      additionalContext.forEach(([key, value]) => {
        const valueStr = typeof value === 'string' ? value : JSON.stringify(value);
        lines.push(`│   ${key}: ${valueStr}`);
      });
    }
  }

  // Console arguments (for console.error/warn)
  if (error.args && error.args.length > 0) {
    lines.push('│');
    lines.push('│ Console Arguments:');
    error.args.forEach((arg, index) => {
      const argStr = typeof arg === 'string' ? arg : JSON.stringify(arg);
      lines.push(`│   [${index}]: ${argStr}`);
    });
  }

  // Bottom border
  lines.push('└─────────────────────────────────────────────────────────────');

  return lines.join('\n');
}

/**
 * Validate client error payload structure
 */
function validateErrorPayload(payload: unknown): payload is ClientErrorPayload {
  if (!payload || typeof payload !== 'object') {
    return false;
  }

  const p = payload as Partial<ClientErrorPayload>;

  return (
    typeof p.type === 'string' &&
    typeof p.severity === 'string' &&
    typeof p.message === 'string' &&
    typeof p.timestamp === 'number'
  );
}

/**
 * POST handler for logging client-side errors
 */
export const POST = withErrorHandling(async (request: NextRequest) => {
  // Only allow in development mode
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'Client error logging is only available in development mode' },
      { status: 403 }
    );
  }

  // Rate limiting (use IP address or fallback identifier)
  const identifier = request.headers.get('x-forwarded-for') || 'default';
  if (isRateLimited(identifier)) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Too many error reports.' },
      { status: 429 }
    );
  }

  // Parse request body
  const body = await parseRequestBody<{ errors: unknown[] }>(request);

  // Validate payload structure
  if (!body || !Array.isArray(body.errors)) {
    throw new ValidationError('Request body must contain an "errors" array', 'INVALID_PAYLOAD');
  }

  // Validate and process each error
  const validErrors: ClientErrorPayload[] = [];
  for (const error of body.errors) {
    if (validateErrorPayload(error)) {
      validErrors.push(error);
    } else {
      logger.warn('Invalid client error payload received', { error });
    }
  }

  // Log each error to server console
  for (const error of validErrors) {
    const formattedError = formatErrorForTerminal(error);
    const useSimpleFormat = process.env.LOG_FORMAT === 'dev';

    // Create a minimal Error object for the logger
    const errorObj = new Error(error.message);
    if (error.stack) {
      errorObj.stack = error.stack;
    }

    // Use different formatting based on mode
    const logMessage = useSimpleFormat ? formattedError : '\n' + formattedError + '\n';

    // Determine log level based on severity
    switch (error.severity) {
      case 'critical':
        logger.error(logMessage, {
          error: errorObj,
          errorMessage: error.message,
          errorStack: error.stack,
          clientError: true,
          type: error.type,
          page: error.context?.page,
          correlationId: error.context?.correlationId,
        });
        break;

      case 'error':
        logger.error(logMessage, {
          error: errorObj,
          errorMessage: error.message,
          errorStack: error.stack,
          clientError: true,
          type: error.type,
          page: error.context?.page,
          correlationId: error.context?.correlationId,
        });
        break;

      case 'warning':
        logger.warn(logMessage, {
          clientError: true,
          type: error.type,
          page: error.context?.page,
          correlationId: error.context?.correlationId,
        });
        break;
    }
  }

  // Always return 200 OK to prevent breaking the client
  return NextResponse.json({
    success: true,
    received: validErrors.length,
    timestamp: new Date().toISOString(),
  });
});
