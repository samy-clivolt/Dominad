#!/usr/bin/env tsx
/**
 * CLI Log Formatter Script
 * Reads logs from stdin, formats them using the formatter utility, and writes to stdout
 *
 * Usage:
 *   pnpm dev | tsx scripts/format-logs.ts
 *   pnpm dev | tsx scripts/format-logs.ts --debug --correlation-ids
 */

import * as readline from 'readline';
import {
  parseLogLine,
  shouldIncludeLog,
  formatLogOutput,
  type FormatterOptions,
  type ParsedLog,
} from '../src/lib/logger/formatter';

/**
 * Parse CLI arguments
 */
function parseArgs(): FormatterOptions {
  const args = process.argv.slice(2);
  const options: FormatterOptions = {};

  for (const arg of args) {
    if (arg === '--debug') {
      options.showDebug = true;
    } else if (arg === '--correlation-ids') {
      options.showCorrelationIds = true;
    } else if (arg === '--include-compilation') {
      options.includeCompilation = true;
    } else if (arg === '--include-routine-requests') {
      options.includeRoutineRequests = true;
    } else if (arg.startsWith('--slow-threshold=')) {
      const value = parseInt(arg.split('=')[1], 10);
      if (!isNaN(value)) {
        options.slowRequestThreshold = value;
      }
    }
  }

  return options;
}

/**
 * Buffer to group related logs
 */
interface LogBuffer {
  logs: ParsedLog[];
  lastCorrelationId?: string;
  lastTimestamp?: number;
}

/**
 * Flush buffered logs to stdout
 */
function flushBuffer(buffer: LogBuffer, options: FormatterOptions): void {
  if (buffer.logs.length === 0) return;

  // Add blank line before this group (unless it's the first output)
  if (buffer.lastTimestamp !== undefined) {
    console.log('');
  }

  // Output all buffered logs
  for (const log of buffer.logs) {
    const formatted = formatLogOutput(log, options);
    console.log(formatted);
  }

  // Clear buffer
  buffer.logs = [];
}

/**
 * Determine if a new log should start a new group
 */
function shouldStartNewGroup(
  buffer: LogBuffer,
  parsedLog: ParsedLog,
  currentTime: number
): boolean {
  // If buffer is empty, don't start new group yet
  if (buffer.logs.length === 0) {
    return false;
  }

  // Start new group if correlation ID changes
  if (
    buffer.lastCorrelationId &&
    parsedLog.correlationId &&
    buffer.lastCorrelationId !== parsedLog.correlationId
  ) {
    return true;
  }

  // Start new group if time gap is > 1 second
  if (buffer.lastTimestamp !== undefined) {
    const timeDiff = currentTime - buffer.lastTimestamp;
    if (timeDiff > 1000) {
      return true;
    }
  }

  return false;
}

/**
 * Main function
 */
async function main(): Promise<void> {
  const options = parseArgs();
  const buffer: LogBuffer = { logs: [] };

  // Create readline interface for stdin
  const rl = readline.createInterface({
    input: process.stdin,
    output: undefined, // Don't echo to stdout
    terminal: false,
  });

  // Process each line
  rl.on('line', (line: string) => {
    if (!line.trim()) return;

    const parsedLog = parseLogLine(line);

    // Filter based on options
    if (!shouldIncludeLog(parsedLog, options)) {
      return;
    }

    const currentTime = Date.now();

    // Check if we should flush buffer and start new group
    if (shouldStartNewGroup(buffer, parsedLog, currentTime)) {
      flushBuffer(buffer, options);
    }

    // Add to buffer
    buffer.logs.push(parsedLog);
    buffer.lastCorrelationId = parsedLog.correlationId || buffer.lastCorrelationId;
    buffer.lastTimestamp = currentTime;
  });

  // Handle stream errors
  rl.on('error', (err: Error) => {
    console.error('Error reading from stdin:', err.message);
    process.exit(1);
  });

  // Flush remaining logs on close
  rl.on('close', () => {
    flushBuffer(buffer, options);
  });

  // Handle process signals gracefully
  process.on('SIGINT', () => {
    flushBuffer(buffer, options);
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    flushBuffer(buffer, options);
    process.exit(0);
  });
}

// Run main function
main().catch((err: Error) => {
  console.error('Fatal error in log formatter:', err.message);
  process.exit(1);
});
