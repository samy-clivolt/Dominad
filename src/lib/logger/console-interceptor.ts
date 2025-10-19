import { logger } from '@/lib/logger';
import { sendErrorToServer } from '@/lib/logger/client-to-server-reporter';

/**
 * Store original console methods
 */
let originalConsoleError: typeof console.error;
let originalConsoleWarn: typeof console.warn;

/**
 * Track if console interceptor has been set up
 */
let isSetup = false;

/**
 * Configuration for console interceptor
 */
interface ConsoleInterceptorConfig {
  /** Filter out Next.js internal warnings (default: true) */
  filterNextJSInternals?: boolean;
  /** Maximum number of arguments to log (default: 10) */
  maxArgs?: number;
}

/**
 * Default configuration
 */
const defaultConfig: Required<ConsoleInterceptorConfig> = {
  filterNextJSInternals: true,
  maxArgs: 10,
};

/**
 * Check if a console message should be filtered out
 * @param args - Console arguments
 * @param config - Interceptor configuration
 * @returns True if message should be filtered
 */
function shouldFilter(args: unknown[], config: Required<ConsoleInterceptorConfig>): boolean {
  if (!config.filterNextJSInternals) {
    return false;
  }

  // Convert args to string for pattern matching
  const message = args.map(arg => String(arg)).join(' ').toLowerCase();

  // Filter out common Next.js internal messages that are too noisy
  const filterPatterns = [
    'downloading',
    'compiled client and server successfully',
    'fast refresh',
    'webpack compiled',
    'next_redirect', // Filter out Next.js redirect errors (these are not real errors)
  ];

  // Filter third-party library debug logs on the client side
  const libraryDebugPatterns = [
    'copilotkit',
    'yoga graphql',
    'mastra agent',
    'graphql schema',
  ];

  // Check if any argument contains NEXT_REDIRECT pattern
  const hasNextRedirect = args.some(arg => {
    if (typeof arg === 'object' && arg !== null) {
      // Check for digest property containing NEXT_REDIRECT
      const obj = arg as Record<string, unknown>;
      if (typeof obj.digest === 'string' && obj.digest.includes('NEXT_REDIRECT')) {
        return true;
      }
    }
    return false;
  });

  return (
    filterPatterns.some(pattern => message.includes(pattern)) ||
    libraryDebugPatterns.some(pattern => message.includes(pattern)) ||
    hasNextRedirect
  );
}

/**
 * Format console arguments into a structured format for logging
 * @param args - Console arguments
 * @param maxArgs - Maximum number of arguments to include
 * @returns Formatted context object
 */
function formatConsoleArgs(args: unknown[], maxArgs: number): Record<string, unknown> {
  const formattedArgs: Record<string, unknown> = {};

  // Limit the number of arguments
  const argsToLog = args.slice(0, maxArgs);

  argsToLog.forEach((arg, index) => {
    // Handle different argument types
    if (arg instanceof Error) {
      formattedArgs[`arg${index}`] = {
        name: arg.name,
        message: arg.message,
        stack: arg.stack,
      };
    } else if (typeof arg === 'object' && arg !== null) {
      try {
        // Try to serialize objects
        formattedArgs[`arg${index}`] = JSON.parse(JSON.stringify(arg));
      } catch {
        // If serialization fails, use string representation
        formattedArgs[`arg${index}`] = String(arg);
      }
    } else {
      formattedArgs[`arg${index}`] = arg;
    }
  });

  // Add count if there were more arguments
  if (args.length > maxArgs) {
    formattedArgs.truncated = `${args.length - maxArgs} more arguments`;
  }

  return formattedArgs;
}

/**
 * Setup console error and warning interceptor
 * This overrides console.error and console.warn to also log through pino logger
 * while preserving the original console behavior
 *
 * @param config - Optional configuration for the interceptor
 *
 * @example
 * // Setup console interceptor when app initializes
 * setupConsoleInterceptor();
 *
 * // With custom config
 * setupConsoleInterceptor({ filterNextJSInternals: false, maxArgs: 5 });
 */
export function setupConsoleInterceptor(config?: ConsoleInterceptorConfig): void {
  // Only run on client-side
  if (typeof window === 'undefined') {
    return;
  }

  // Prevent duplicate setup
  if (isSetup) {
    return;
  }

  const finalConfig = { ...defaultConfig, ...config };

  // Store original console methods
  originalConsoleError = console.error;
  originalConsoleWarn = console.warn;

  /**
   * Override console.error
   */
  console.error = (...args: unknown[]) => {
    // Always call original console.error first
    originalConsoleError.apply(console, args);

    // Skip if should be filtered
    if (shouldFilter(args, finalConfig)) {
      return;
    }

    // Extract error if first argument is an Error
    const error = args[0] instanceof Error ? args[0] : undefined;

    // Log through pino logger
    if (error) {
      logger.error('Console error', {
        error,
        errorMessage: error.message,
        errorStack: error.stack,
        consoleArgs: formatConsoleArgs(args.slice(1), finalConfig.maxArgs),
        environment: 'client',
        pageRoute: window.location.pathname,
      });

      // Send to server for terminal logging
      sendErrorToServer({
        type: 'console-error',
        severity: 'error',
        message: error.message,
        stack: error.stack,
        context: {
          page: window.location.pathname,
          environment: 'client',
        },
        timestamp: Date.now(),
        args: args.slice(1),
      });
    } else {
      const errorMessage = String(args[0] || 'Unknown error');
      logger.error('Console error', {
        error: new Error(errorMessage),
        errorMessage,
        consoleArgs: formatConsoleArgs(args, finalConfig.maxArgs),
        environment: 'client',
        pageRoute: window.location.pathname,
      });

      // Send to server for terminal logging
      sendErrorToServer({
        type: 'console-error',
        severity: 'error',
        message: errorMessage,
        context: {
          page: window.location.pathname,
          environment: 'client',
        },
        timestamp: Date.now(),
        args: args,
      });
    }
  };

  /**
   * Override console.warn
   */
  console.warn = (...args: unknown[]) => {
    // Always call original console.warn first
    originalConsoleWarn.apply(console, args);

    // Skip if should be filtered
    if (shouldFilter(args, finalConfig)) {
      return;
    }

    const warningMessage = String(args[0] || 'Unknown warning');

    // Log through pino logger
    logger.warn('Console warning', {
      warningMessage,
      consoleArgs: formatConsoleArgs(args, finalConfig.maxArgs),
      environment: 'client',
      pageRoute: window.location.pathname,
    });

    // Send to server for terminal logging
    sendErrorToServer({
      type: 'console-warn',
      severity: 'warning',
      message: warningMessage,
      context: {
        page: window.location.pathname,
        environment: 'client',
      },
      timestamp: Date.now(),
      args: args,
    });
  };

  isSetup = true;
}

/**
 * Restore original console methods
 * This removes the interceptor and restores console.error and console.warn
 * to their original implementations
 *
 * @example
 * // Cleanup when component unmounts
 * useEffect(() => {
 *   setupConsoleInterceptor();
 *   return () => restoreConsole();
 * }, []);
 */
export function restoreConsole(): void {
  if (!isSetup) {
    return;
  }

  if (typeof window === 'undefined') {
    return;
  }

  // Restore original console methods
  if (originalConsoleError) {
    console.error = originalConsoleError;
  }

  if (originalConsoleWarn) {
    console.warn = originalConsoleWarn;
  }

  isSetup = false;
}
