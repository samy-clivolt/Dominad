/**
 * Development-friendly log formatter for simplified terminal output
 * Converts verbose JSON logs to clean, readable single-line format
 */

interface DevFormatterOptions {
  useColor?: boolean;
  showTimestamp?: boolean;
  showCorrelationId?: boolean;
  groupSimilarLogs?: boolean;
  maxMessageLength?: number;
}

interface LogEntry {
  level: number;
  time: number;
  msg: string;
  correlationId?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  duration?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// ANSI color codes for different log levels
const colors = {
  trace: '\x1b[90m',    // Gray
  debug: '\x1b[36m',    // Cyan
  info: '\x1b[32m',     // Green
  warn: '\x1b[33m',     // Yellow
  error: '\x1b[31m',    // Red
  fatal: '\x1b[35m',    // Magenta
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  bold: '\x1b[1m'
};

// Map Pino numeric levels to names
const levelNames: Record<number, string> = {
  10: 'TRACE',
  20: 'DEBUG',
  30: 'INFO',
  40: 'WARN',
  50: 'ERROR',
  60: 'FATAL'
};

// Track recent logs to detect and group duplicates
const recentLogs = new Map<string, { count: number; lastTime: number }>();
const LOG_GROUPING_WINDOW = 5000; // Group similar logs within 5 seconds

/**
 * Format timestamp as HH:MM:SS
 */
function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Format duration in a human-readable way
 */
function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

/**
 * Generate a log signature for duplicate detection
 */
function getLogSignature(log: LogEntry): string {
  const parts = [log.msg];
  if (log.method) parts.push(log.method);
  if (log.url) parts.push(log.url);
  return parts.join('|');
}

/**
 * Check if this is a routine/noisy log that should be filtered
 */
function isRoutineLog(log: LogEntry): boolean {
  const msg = log.msg.toLowerCase();

  // Filter out routine database operations
  if (msg.includes('executing query') || msg.includes('query completed')) {
    return true;
  }

  // Filter out repetitive "fetching" and "found" messages
  if (msg.includes('fetching') && log.level <= 30) {
    return true;
  }

  // Filter out Next.js compilation messages
  if (msg.includes('compiled') || msg.includes('compiling') || msg.includes('building')) {
    return true;
  }

  // Filter out library debug logs
  if (msg.includes('copilotkit') || msg.includes('yoga') || msg.includes('mastra')) {
    return true;
  }

  return false;
}

/**
 * Format an HTTP request log into a concise single line
 */
function formatHttpRequest(log: LogEntry, options: DevFormatterOptions): string {
  const parts = [];

  if (options.showTimestamp) {
    parts.push(`[${formatTime(log.time)}]`);
  }

  // Method and URL
  const method = log.method || 'HTTP';
  const url = log.url || log.path || 'unknown';
  const status = log.statusCode || log.status || '---';

  // Color code based on status
  let statusColor = colors.info;
  if (status >= 500) statusColor = colors.error;
  else if (status >= 400) statusColor = colors.warn;
  else if (status >= 300) statusColor = colors.info;

  if (options.useColor) {
    parts.push(`${colors.bold}${method}${colors.reset} ${url} → ${statusColor}${status}${colors.reset}`);
  } else {
    parts.push(`${method} ${url} → ${status}`);
  }

  // Add duration if available
  if (log.duration) {
    const durationFormatted = formatDuration(log.duration);
    if (options.useColor && log.duration > 5000) {
      parts.push(`${colors.warn}(${durationFormatted})${colors.reset}`);
    } else {
      parts.push(`(${durationFormatted})`);
    }
  }

  // Add any additional context
  if (log.msg && !log.msg.includes('Request') && !log.msg.includes('Response')) {
    parts.push(`- ${log.msg}`);
  }

  return parts.join(' ');
}

/**
 * Format an error log with stack trace
 */
function formatError(log: LogEntry, options: DevFormatterOptions): string[] {
  const lines = [];
  const level = levelNames[log.level] || 'LOG';

  // Main error line
  const mainLine = [];
  if (options.showTimestamp) {
    mainLine.push(`[${formatTime(log.time)}]`);
  }

  if (options.useColor) {
    mainLine.push(`${colors.error}[${level}]${colors.reset}`);
  } else {
    mainLine.push(`[${level}]`);
  }

  mainLine.push(log.msg || 'Error occurred');

  if (options.showCorrelationId && log.correlationId) {
    mainLine.push(`${colors.dim}[${log.correlationId}]${colors.reset}`);
  }

  lines.push(mainLine.join(' '));

  // Error details
  if (log.error) {
    const error = typeof log.error === 'string' ? log.error : log.error.message || 'Unknown error';
    lines.push(`  ${colors.error}↳ ${error}${colors.reset}`);

    // Stack trace (first 3 lines only for dev mode)
    if (log.error.stack) {
      const stackLines = log.error.stack.split('\n').slice(1, 4);
      stackLines.forEach((line: string) => {
        lines.push(`    ${colors.dim}${line.trim()}${colors.reset}`);
      });
    }
  }

  return lines;
}

/**
 * Main formatter function for development mode
 */
export function formatDevLog(log: LogEntry, options: DevFormatterOptions = {}): string | null {
  // Set defaults
  const opts: DevFormatterOptions = {
    useColor: process.env.NO_COLOR !== '1',
    showTimestamp: true,
    showCorrelationId: false,
    groupSimilarLogs: true,
    maxMessageLength: 120,
    ...options
  };

  // Filter out routine logs in dev mode
  if (process.env.LOG_SHOW_ROUTINE !== 'true' && isRoutineLog(log)) {
    return null;
  }

  // Handle log grouping for duplicate detection
  if (opts.groupSimilarLogs) {
    const signature = getLogSignature(log);
    const now = Date.now();
    const recent = recentLogs.get(signature);

    if (recent) {
      // Check if within grouping window
      if (now - recent.lastTime < LOG_GROUPING_WINDOW) {
        recent.count++;
        recent.lastTime = now;

        // Only show every 10th occurrence
        if (recent.count % 10 !== 0) {
          return null;
        }

        // Add count indicator to the log
        log.msg = `${log.msg} (×${recent.count})`;
      } else {
        // Reset if outside window
        recentLogs.set(signature, { count: 1, lastTime: now });
      }
    } else {
      recentLogs.set(signature, { count: 1, lastTime: now });
    }

    // Clean up old entries
    if (recentLogs.size > 100) {
      const cutoff = now - LOG_GROUPING_WINDOW * 2;
      for (const [key, value] of recentLogs.entries()) {
        if (value.lastTime < cutoff) {
          recentLogs.delete(key);
        }
      }
    }
  }

  // Format HTTP requests specially
  if (log.method || log.url || log.statusCode) {
    return formatHttpRequest(log, opts);
  }

  // Format errors with stack traces
  if (log.level >= 50 || log.error) {
    return formatError(log, opts).join('\n');
  }

  // Format regular log messages
  const parts = [];

  if (opts.showTimestamp) {
    parts.push(`[${formatTime(log.time)}]`);
  }

  // Add level with color
  const level = levelNames[log.level] || 'LOG';
  if (opts.useColor) {
    let levelColor = colors.info;
    if (log.level >= 50) levelColor = colors.error;
    else if (log.level >= 40) levelColor = colors.warn;
    else if (log.level <= 20) levelColor = colors.debug;

    parts.push(`${levelColor}[${level.padEnd(5)}]${colors.reset}`);
  } else {
    parts.push(`[${level.padEnd(5)}]`);
  }

  // Add message (truncate if too long)
  let message = log.msg || '';
  if (opts.maxMessageLength && message.length > opts.maxMessageLength) {
    message = message.substring(0, opts.maxMessageLength - 3) + '...';
  }
  parts.push(message);

  // Add key context fields
  const contextFields = [];
  if (log.competitorId) contextFields.push(`competitor=${log.competitorId}`);
  if (log.taskId) contextFields.push(`task=${log.taskId}`);
  if (log.agentName) contextFields.push(`agent=${log.agentName}`);
  if (log.userId) contextFields.push(`user=${log.userId}`);

  if (contextFields.length > 0) {
    parts.push(`${colors.dim}(${contextFields.join(', ')})${colors.reset}`);
  }

  // Show correlation ID for warnings/errors or if explicitly requested
  if ((opts.showCorrelationId || log.level >= 40) && log.correlationId) {
    parts.push(`${colors.dim}[${log.correlationId}]${colors.reset}`);
  }

  return parts.join(' ');
}

/**
 * Create a transform stream for Pino that formats logs for development
 */
export function createDevTransform(options: DevFormatterOptions = {}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (log: any): string | null => {
    // Parse if it's a string
    if (typeof log === 'string') {
      try {
        log = JSON.parse(log);
      } catch {
        return log; // Return as-is if not JSON
      }
    }

    return formatDevLog(log, options);
  };
}

/**
 * Format request summary for concise output
 */
export function formatRequestSummary(requests: LogEntry[]): string {
  if (requests.length === 0) return '';

  // Group by endpoint
  const grouped = new Map<string, LogEntry[]>();
  requests.forEach(req => {
    const key = `${req.method} ${req.url}`;
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)!.push(req);
  });

  const lines = [];
  lines.push(`${colors.bold}Request Summary:${colors.reset}`);

  grouped.forEach((reqs, endpoint) => {
    const avgDuration = reqs.reduce((sum, r) => sum + (r.duration || 0), 0) / reqs.length;
    const successCount = reqs.filter(r => r.statusCode && r.statusCode < 400).length;
    const errorCount = reqs.filter(r => r.statusCode && r.statusCode >= 400).length;

    let statusSummary = `${successCount} OK`;
    if (errorCount > 0) {
      statusSummary += `, ${colors.error}${errorCount} errors${colors.reset}`;
    }

    lines.push(`  ${endpoint} - ${reqs.length} calls (${statusSummary}) avg: ${formatDuration(avgDuration)}`);
  });

  return lines.join('\n');
}

/**
 * Clean up resources (call on shutdown)
 */
export function cleanup() {
  recentLogs.clear();
}