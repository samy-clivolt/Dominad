/**
 * Log Formatter Examples
 * Demonstrates how different log inputs are parsed and formatted
 */

import {
  parseLogLine,
  shouldIncludeLog,
  formatLogOutput,
} from './formatter';

/**
 * Example 1: Next.js Compilation Log (Filtered Out)
 */
export function example1_CompilationLog() {
  const input = ' ✓ Compiled /api/competitors in 234ms';
  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);

  console.log('=== Example 1: Next.js Compilation Log ===');
  console.log('Input:', input);
  console.log('Parsed:', parsed);
  console.log('Should Include:', shouldInclude);
  console.log('Output: (filtered out - no output)');
  console.log('');
}

/**
 * Example 2: Structured JSON Error Log
 */
export function example2_JsonErrorLog() {
  const input = JSON.stringify({
    level: 'error',
    time: '2025-10-12T11:22:15.789Z',
    pid: 12345,
    hostname: 'localhost',
    msg: 'Failed to fetch ads for competitor xyz',
    correlationId: 'req_1728734535789_def456',
    errorMessage: 'Connection timeout after 30s',
  });

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);
  const formatted = shouldInclude ? formatLogOutput(parsed) : null;

  console.log('=== Example 2: Structured JSON Error Log ===');
  console.log('Input:', input);
  console.log('Parsed:', JSON.stringify(parsed, null, 2));
  console.log('Should Include:', shouldInclude);
  console.log('Output:');
  console.log(formatted);
  console.log('');
}

/**
 * Example 3: Database Connection Log
 */
export function example3_DatabaseLog() {
  const input = JSON.stringify({
    level: 'info',
    time: '2025-10-12T11:21:23.456Z',
    pid: 12345,
    hostname: 'localhost',
    msg: 'Connecting to local database: file:./dev.db',
    correlationId: 'req_1728734483456_abc123',
  });

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);
  const formatted = shouldInclude ? formatLogOutput(parsed) : null;

  console.log('=== Example 3: Database Connection Log ===');
  console.log('Input:', input);
  console.log('Output:');
  console.log(formatted);
  console.log('Expected: [11:21:23] [INFO] Connecting to local database: file:./dev.db');
  console.log('');
}

/**
 * Example 4: HTTP GET 200 Request (Filtered Out)
 */
export function example4_RoutineGetRequest() {
  const input = JSON.stringify({
    level: 'info',
    time: '2025-10-12T11:23:00.123Z',
    msg: 'GET /api/competitors - Fetching all competitors',
    method: 'GET',
    responseStatus: 200,
    correlationId: 'req_1728734580123_xyz789',
  });

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);

  console.log('=== Example 4: HTTP GET 200 Request ===');
  console.log('Input:', input);
  console.log('Should Include:', shouldInclude);
  console.log('Output: (filtered out - no output)');
  console.log('');
}

/**
 * Example 5: HTTP POST 500 Error
 */
export function example5_PostErrorRequest() {
  const input = JSON.stringify({
    level: 'error',
    time: '2025-10-12T11:24:30.456Z',
    msg: 'POST /api/competitors - Failed to create competitor',
    method: 'POST',
    responseStatus: 500,
    correlationId: 'req_1728734670456_err123',
    errorMessage: 'Database constraint violation',
    errorStack: 'Error: Database constraint violation\n    at createCompetitor (db.ts:123)\n    at POST (route.ts:45)',
  });

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);
  const formatted = shouldInclude ? formatLogOutput(parsed) : null;

  console.log('=== Example 5: HTTP POST 500 Error ===');
  console.log('Input:', input);
  console.log('Output:');
  console.log(formatted);
  console.log('');
}

/**
 * Example 6: Slow Request (>5s)
 */
export function example6_SlowRequest() {
  const input = JSON.stringify({
    level: 'warn',
    time: '2025-10-12T11:25:00.000Z',
    msg: 'GET /api/ads/scrape - Request completed',
    method: 'GET',
    responseStatus: 200,
    duration: 7500, // 7.5 seconds
    correlationId: 'req_1728734700000_slow123',
  });

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);
  const formatted = shouldInclude ? formatLogOutput(parsed) : null;

  console.log('=== Example 6: Slow Request (>5s) ===');
  console.log('Input:', input);
  console.log('Output:');
  console.log(formatted);
  console.log('');
}

/**
 * Example 7: Debug Log (Filtered by Default)
 */
export function example7_DebugLog() {
  const input = JSON.stringify({
    level: 20, // Pino numeric level for debug
    time: '2025-10-12T11:26:00.000Z',
    msg: 'Detailed trace information for debugging',
  });

  const parsed = parseLogLine(input);
  const shouldIncludeDefault = shouldIncludeLog(parsed);
  const shouldIncludeWithDebug = shouldIncludeLog(parsed, { showDebug: true });

  console.log('=== Example 7: Debug Log ===');
  console.log('Input:', input);
  console.log('Should Include (default):', shouldIncludeDefault);
  console.log('Should Include (with --debug):', shouldIncludeWithDebug);
  console.log('Output (default): (filtered out - no output)');
  console.log('Output (with --debug):');
  if (shouldIncludeWithDebug) {
    console.log(formatLogOutput(parsed, { showDebug: true }));
  }
  console.log('');
}

/**
 * Example 8: Plain Text Log
 */
export function example8_PlainTextLog() {
  const input = '[INFO] Server started on port 3000';

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);
  const formatted = shouldInclude ? formatLogOutput(parsed) : null;

  console.log('=== Example 8: Plain Text Log ===');
  console.log('Input:', input);
  console.log('Output:');
  console.log(formatted);
  console.log('');
}

/**
 * Example 9: Malformed JSON (Falls Back to Plain Text)
 */
export function example9_MalformedJson() {
  const input = '{"level":"info","time":"2025-10-12T11:27:00.000Z",invalid}';

  const parsed = parseLogLine(input);
  const shouldInclude = shouldIncludeLog(parsed);
  const formatted = shouldInclude ? formatLogOutput(parsed) : null;

  console.log('=== Example 9: Malformed JSON ===');
  console.log('Input:', input);
  console.log('Parsed:', JSON.stringify(parsed, null, 2));
  console.log('Output:');
  console.log(formatted);
  console.log('Note: Falls back to plain text parsing');
  console.log('');
}

/**
 * Example 10: Correlation IDs with Options
 */
export function example10_CorrelationIds() {
  const input = JSON.stringify({
    level: 'info',
    time: '2025-10-12T11:28:00.000Z',
    msg: 'Processing workflow step 3',
    correlationId: 'req_1728734880000_workflow456',
  });

  const parsed = parseLogLine(input);
  const formattedDefault = formatLogOutput(parsed);
  const formattedWithCorrelation = formatLogOutput(parsed, { showCorrelationIds: true });

  console.log('=== Example 10: Correlation IDs with Options ===');
  console.log('Input:', input);
  console.log('Output (default):');
  console.log(formattedDefault);
  console.log('Output (with --correlation-ids):');
  console.log(formattedWithCorrelation);
  console.log('');
}

/**
 * Run all examples
 */
export function runAllExamples() {
  console.log('\n📋 Log Formatter Examples\n');
  console.log('='.repeat(80));
  console.log('');

  example1_CompilationLog();
  example2_JsonErrorLog();
  example3_DatabaseLog();
  example4_RoutineGetRequest();
  example5_PostErrorRequest();
  example6_SlowRequest();
  example7_DebugLog();
  example8_PlainTextLog();
  example9_MalformedJson();
  example10_CorrelationIds();

  console.log('='.repeat(80));
  console.log('\n✅ All examples completed\n');
}

// Run examples if this file is executed directly
if (require.main === module) {
  runAllExamples();
}
