/**
 * Log Formatter Utility
 * Parses and formats application logs for improved readability during development
 */

/**
 * Parsed log entry structure
 */
export interface ParsedLog {
  /** Original raw log line */
  raw: string;
  /** ISO timestamp string */
  timestamp?: string;
  /** Log level: debug, info, warn, error */
  level?: string;
  /** Pino numeric level (10=trace, 20=debug, 30=info, 40=warn, 50=error) */
  numericLevel?: number;
  /** Main log message */
  message?: string;
  /** Correlation ID for request tracking */
  correlationId?: string;
  /** HTTP status code if present */
  statusCode?: number;
  /** HTTP method if present */
  httpMethod?: string;
  /** Error details */
  error?: {
    message?: string;
    stack?: string;
    name?: string;
  };
  /** Additional context fields */
  context?: Record<string, unknown>;
}

/**
 * Formatter configuration options
 */
export interface FormatterOptions {
  /** Include DEBUG level logs (default: false) */
  showDebug?: boolean;
  /** Show correlation IDs for all logs (default: false, always shown for errors) */
  showCorrelationIds?: boolean;
  /** Threshold in ms for slow request warnings (default: 5000) */
  slowRequestThreshold?: number;
  /** Include Next.js compilation messages (default: false) */
  includeCompilation?: boolean;
  /** Include successful routine HTTP requests (default: false) */
  includeRoutineRequests?: boolean;
}

/**
 * Default formatter options
 */
export const DEFAULT_OPTIONS: Required<FormatterOptions> = {
  showDebug: false,
  showCorrelationIds: false,
  slowRequestThreshold: 5000,
  includeCompilation: false,
  includeRoutineRequests: false,
};

/**
 * Remove ANSI color codes from text
 * @param text - Text containing ANSI codes
 * @returns Clean text without ANSI codes
 *
 * @example
 * removeAnsiCodes('\x1b[32mGreen text\x1b[0m') // Returns: 'Green text'
 */
export function removeAnsiCodes(text: string): string {
  return text.replace(/\x1b\[[0-9;]*m/g, '');
}

/**
 * Format timestamp to [HH:MM:SS] format
 * @param timestamp - ISO 8601 timestamp or Unix timestamp
 * @returns Formatted timestamp string
 *
 * @example
 * formatTimestamp('2025-10-12T11:21:23.456Z') // Returns: '[11:21:23]'
 * formatTimestamp(1728734483456) // Returns: '[11:21:23]'
 */
export function formatTimestamp(timestamp: string | number | undefined): string {
  if (!timestamp) return '[??:??:??]';

  try {
    const date = typeof timestamp === 'number' ? new Date(timestamp) : new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `[${hours}:${minutes}:${seconds}]`;
  } catch {
    return '[??:??:??]';
  }
}

/**
 * Format log level to uppercase [LEVEL] format
 * @param level - Log level string or numeric level
 * @returns Formatted log level
 *
 * @example
 * formatLogLevel('info') // Returns: '[INFO]'
 * formatLogLevel(30) // Returns: '[INFO]'
 */
export function formatLogLevel(level: string | number | undefined): string {
  if (typeof level === 'number') {
    // Map Pino numeric levels to string labels
    const levelMap: Record<number, string> = {
      10: 'TRACE',
      20: 'DEBUG',
      30: 'INFO',
      40: 'WARN',
      50: 'ERROR',
      60: 'FATAL',
    };
    level = levelMap[level] || 'UNKNOWN';
  }

  if (!level) return '[UNKNOWN]';

  return `[${level.toString().toUpperCase()}]`;
}

/**
 * Detect if log line is a Next.js compilation message
 * @param message - Log message text
 * @returns True if message is a compilation log
 *
 * @example
 * isCompilationMessage('✓ Compiled /api/competitors in 234ms') // Returns: true
 * isCompilationMessage('○ Compiling /dashboard ...') // Returns: true
 * isCompilationMessage('User logged in') // Returns: false
 */
export function isCompilationMessage(message: string): boolean {
  const cleanMessage = removeAnsiCodes(message);
  const compilationPatterns = [
    /✓\s+Compiled/i,
    /○\s+Compiling/i,
    /⚠.*webpack/i,
    /Fast Refresh/i,
    /Building static\s+pages/i,
    /Generating static\s+pages/i,
    /turbopack.*compiled/i,
    /bundle size:/i,
    /Route\s+\(.*\)\s+compiled/i,
    /Package.*can't be external/i,
    /serverExternalPackages/i,
    /Try to install it into the project directory/i,
    /npm install.*from the project directory/i,
    /^\s+(GET|POST|PUT|PATCH|DELETE)\s+.*\d{3}\s+in\s+\d+ms/i,  // Next.js HTTP request summaries
  ];

  return compilationPatterns.some((pattern) => pattern.test(cleanMessage));
}

/**
 * Detect if log is a successful routine HTTP request (200/304 status)
 * @param message - Log message text
 * @param statusCode - HTTP status code if available
 * @returns True if log is a routine successful request
 *
 * @example
 * isRoutineRequest('GET /api/competitors - 200', 200) // Returns: true
 * isRoutineRequest('POST /api/competitors - 500', 500) // Returns: false
 */
export function isRoutineRequest(message: string, statusCode?: number): boolean {
  // Check for successful status codes
  if (statusCode && (statusCode === 200 || statusCode === 304)) {
    // Check if it's a GET request (most common routine requests)
    const cleanMessage = removeAnsiCodes(message);
    if (/\bGET\b/i.test(cleanMessage)) {
      return true;
    }
  }

  return false;
}

/**
 * Determine if log is a debug log that should be excluded
 * @param level - Log level
 * @returns True if log should be excluded as debug
 *
 * @example
 * isDebugLog('debug') // Returns: true
 * isDebugLog('info') // Returns: false
 */
export function isDebugLog(level: string | number | undefined): boolean {
  if (typeof level === 'number') {
    // Pino levels: 10=trace, 20=debug
    return level <= 20;
  }

  const levelStr = level?.toString().toLowerCase();
  return levelStr === 'debug' || levelStr === 'trace';
}

/**
 * Detect if log is a third-party library debug log
 * These are verbose internal logs from CopilotKit, Mastra, Yoga GraphQL, etc.
 * that should be filtered out by default
 *
 * @param message - Log message text
 * @param context - Log context object
 * @returns True if log is a library debug log that should be filtered
 *
 * @example
 * isLibraryDebugLog('[21:15:03.XXX] DEBUG: GraphQL schema building') // Returns: true
 * isLibraryDebugLog('User logged in') // Returns: false
 */
export function isLibraryDebugLog(message: string, context?: Record<string, unknown>): boolean {
  const cleanMessage = removeAnsiCodes(message).toLowerCase();

  // Filter timestamp-prefixed DEBUG logs (e.g., "[21:15:03.XXX] DEBUG:")
  if (/\[\d{2}:\d{2}:\d{2}\.\d+\]\s+DEBUG:/i.test(cleanMessage)) {
    return true;
  }

  // Filter component-specific library logs
  if (context?.component) {
    const component = String(context.component).toLowerCase();
    if (
      component.includes('yoga graphql') ||
      component.includes('copilotresolver') ||
      component === 'agent' ||
      component === 'storage' ||
      component.includes('mastra') ||
      component === 'database' // Added database component filtering
    ) {
      return true;
    }
  }

  // Filter CopilotKit internal logs
  const copilotKitPatterns = [
    /\[copilotkit\]/i,
    /copilotkit.*runtime/i,
    /copilotkit.*agent/i,
    /available agents:/i,
    /copilotKitContext:/i,
    /^\s*(POST|GET|PUT|PATCH|DELETE)\s+\/api\/copilotkit/i,  // HTTP request lines to copilotkit
  ];

  // Filter Mastra agent initialization and internal logs
  const mastraPatterns = [
    /mastra.*agent.*initialization/i,
    /mastra.*config/i,
    /mastra.*telemetry/i,
    /agent.*initialized/i,
    /\[agents:/i,  // [Agents:sample_agent] initialized
    /logger updated/i,  // Logger updated [component=X]
    /\[component=/i,  // [component=X] [name=Y]
    /globalThis\.\___MASTRA/i,  // Mastra telemetry warnings
  ];

  // Filter Yoga GraphQL processing logs
  const yogaPatterns = [
    /yoga.*graphql/i,
    /graphql.*schema.*building/i,
    /graphql.*schema.*built/i,
    /graphql.*processing/i,
    /graphql.*parameters/i,
    /graphql.*context/i,
    /event source created/i,
    /creating.*endpoint/i,
    /parsing.*request.*extract.*parameters/i,
  ];

  // Filter verbose object dumps (logs with many nested objects or long JSON strings)
  const verbosePatterns = [
    /\{[\s\S]*?\{[\s\S]*?\{/,  // Triple nested braces indicate deep object dumps
    /specificationVersion.*supportedUrls/i,  // Agent model configuration dumps
    /OpenAIResponsesLanguageModel/i,  // OpenAI model dumps
  ];

  // Enhanced filtering for routine operations
  const routineOperationPatterns = [
    // Database connection logs
    /database.*connect/i,
    /pool.*connection/i,
    /executing.*query/i,
    /query.*completed/i,
    /transaction.*started/i,
    /transaction.*committed/i,

    // Repetitive fetching and found messages
    /^fetching\s+/i,
    /^found\s+\d+/i,
    /^loading\s+/i,
    /^loaded\s+/i,
    /^processing\s+/i,
    /^processed\s+/i,

    // API middleware logs
    /request.*started/i,
    /request.*completed/i,
    /response.*sent/i,
    /middleware.*executed/i,

    // Cache operations
    /cache\s+(hit|miss)/i,
    /cached\s+result/i,

    // File system operations
    /reading\s+file/i,
    /writing\s+file/i,
    /file\s+saved/i,
  ];

  const allPatterns = [
    ...copilotKitPatterns,
    ...mastraPatterns,
    ...yogaPatterns,
    ...verbosePatterns,
    ...routineOperationPatterns,
  ];

  return allPatterns.some((pattern) => pattern.test(cleanMessage));
}

/**
 * Parse a log line into structured format
 * Handles both JSON (Pino) and plain text log formats
 *
 * @param line - Raw log line
 * @returns Parsed log object
 *
 * @example
 * // JSON log
 * parseLogLine('{"level":"info","time":"2025-10-12T11:21:23.456Z","msg":"DB connected"}')
 * // Returns: { level: 'info', timestamp: '2025-10-12T11:21:23.456Z', message: 'DB connected', ... }
 *
 * // Plain text log
 * parseLogLine('[INFO] Database connected')
 * // Returns: { level: 'info', message: 'Database connected', raw: '[INFO] Database connected' }
 */
export function parseLogLine(line: string): ParsedLog {
  const cleanLine = removeAnsiCodes(line.trim());

  // Try parsing as JSON (Pino format)
  if (cleanLine.startsWith('{')) {
    try {
      const json = JSON.parse(cleanLine);

      return {
        raw: line,
        timestamp: json.time,
        level: json.level,
        numericLevel: typeof json.level === 'number' ? json.level : undefined,
        message: json.msg,
        correlationId: json.correlationId,
        statusCode: json.responseStatus || json.statusCode,
        httpMethod: json.method,
        error: json.error || json.errorMessage
          ? {
              message: json.errorMessage || json.error?.message,
              stack: json.errorStack || json.error?.stack,
              name: json.errorName || json.error?.name,
            }
          : undefined,
        context: json,
      };
    } catch {
      // Not valid JSON, treat as plain text
    }
  }

  // Parse plain text format
  const result: ParsedLog = { raw: line };

  // Extract log level from patterns like [INFO], [ERROR], etc.
  const levelMatch = cleanLine.match(/\[(DEBUG|INFO|WARN|ERROR|TRACE|FATAL)\]/i);
  if (levelMatch) {
    result.level = levelMatch[1].toLowerCase();
  }

  // Extract timestamp from patterns like [HH:MM:SS]
  const timestampMatch = cleanLine.match(/\[(\d{2}:\d{2}:\d{2})\]/);
  if (timestampMatch) {
    result.timestamp = timestampMatch[1];
  }

  // Extract HTTP method
  const methodMatch = cleanLine.match(/\b(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/i);
  if (methodMatch) {
    result.httpMethod = methodMatch[1].toUpperCase();
  }

  // Extract status code
  const statusMatch = cleanLine.match(/\b([2-5]\d{2})\b/);
  if (statusMatch) {
    result.statusCode = parseInt(statusMatch[1], 10);
  }

  // Extract correlation ID
  const correlationMatch = cleanLine.match(/\[?(req_\d+_[a-z0-9]+)\]?/i);
  if (correlationMatch) {
    result.correlationId = correlationMatch[1];
  }

  // Extract message (remove timestamp and level prefixes)
  let message = cleanLine;
  message = message.replace(/^\[(\d{2}:\d{2}:\d{2})\]\s*/, '');
  message = message.replace(/^\[(DEBUG|INFO|WARN|ERROR|TRACE|FATAL)\]\s*/i, '');
  result.message = message || cleanLine;

  return result;
}

/**
 * Determine if a parsed log should be included based on filtering rules
 * @param parsedLog - Parsed log entry
 * @param options - Formatter options
 * @returns True if log should be included in output
 *
 * @example
 * shouldIncludeLog({ level: 'debug', message: 'Trace info' }, { showDebug: false })
 * // Returns: false
 *
 * shouldIncludeLog({ level: 'error', message: 'DB error' }, { showDebug: false })
 * // Returns: true
 */
export function shouldIncludeLog(parsedLog: ParsedLog, options: FormatterOptions = {}): boolean {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Filter compilation messages
  if (!opts.includeCompilation && parsedLog.message && isCompilationMessage(parsedLog.message)) {
    return false;
  }

  // Filter third-party library debug logs (unless showDebug is true)
  if (!opts.showDebug && parsedLog.message && isLibraryDebugLog(parsedLog.message, parsedLog.context)) {
    return false;
  }

  // Filter debug logs
  if (!opts.showDebug && isDebugLog(parsedLog.level || parsedLog.numericLevel)) {
    return false;
  }

  // Always include warnings and errors regardless of routine request filter
  const isWarnOrError =
    parsedLog.level === 'warn' || parsedLog.level === 'error' ||
    parsedLog.numericLevel === 40 || parsedLog.numericLevel === 50 ||
    parsedLog.numericLevel === 60; // fatal

  // Filter routine successful requests (but not warns/errors)
  if (
    !isWarnOrError &&
    !opts.includeRoutineRequests &&
    parsedLog.message &&
    isRoutineRequest(parsedLog.message, parsedLog.statusCode)
  ) {
    return false;
  }

  return true;
}

/**
 * Format a parsed log entry into readable output string
 * @param parsedLog - Parsed log entry
 * @param options - Formatter options
 * @returns Formatted log string (may be multiple lines)
 *
 * @example
 * formatLogOutput({
 *   timestamp: '2025-10-12T11:21:23.456Z',
 *   level: 'info',
 *   message: 'Database connected',
 * })
 * // Returns: '[11:21:23] [INFO] Database connected'
 */
export function formatLogOutput(parsedLog: ParsedLog, options: FormatterOptions = {}): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const lines: string[] = [];

  // Format main log line
  const timestamp = formatTimestamp(parsedLog.timestamp);
  const level = formatLogLevel(parsedLog.level || parsedLog.numericLevel);
  const message = parsedLog.message || parsedLog.raw;

  // Include correlation ID if it's an error or if option is enabled
  const showCorrelation =
    opts.showCorrelationIds ||
    (parsedLog.level === 'error' || parsedLog.numericLevel === 50) ||
    (parsedLog.level === 'warn' || parsedLog.numericLevel === 40);

  const correlationSuffix =
    showCorrelation && parsedLog.correlationId ? ` [${parsedLog.correlationId}]` : '';

  lines.push(`${timestamp} ${level} ${message}${correlationSuffix}`);

  // Add error details if present
  if (parsedLog.error) {
    if (parsedLog.error.message) {
      lines.push(`${timestamp} ${level} Details: ${parsedLog.error.message}`);
    }
    if (parsedLog.error.stack && parsedLog.level === 'error') {
      // Include first 3 lines of stack trace for errors
      const stackLines = parsedLog.error.stack.split('\n').slice(0, 3);
      stackLines.forEach((stackLine) => {
        lines.push(`${timestamp} ${level}   ${stackLine.trim()}`);
      });
    }
  }

  // Detect slow requests
  if (parsedLog.context?.duration && typeof parsedLog.context.duration === 'number' && parsedLog.context.duration > opts.slowRequestThreshold) {
    const durationSec = (parsedLog.context.duration / 1000).toFixed(2);
    lines.push(`${timestamp} [WARN] Slow request detected: ${durationSec}s`);
  }

  return lines.join('\n');
}
