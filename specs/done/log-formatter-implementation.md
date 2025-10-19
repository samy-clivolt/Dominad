# Chore: Log Formatter Implementation

## Chore Description
Implement a log formatter utility that parses application logs and outputs only relevant, properly formatted log entries. The formatter will process raw stdout logs from the Next.js application and filter/format them according to severity levels (ERROR, WARN, INFO) while removing noise like routine compilation messages, debug logs, and successful routine requests. The output will use a consistent timestamp format and group related logs together for better readability during development.

## Relevant Files
Use these files to resolve the chore:

- **src/lib/logger.ts** - Main logger implementation using Pino
  - Contains the core Logger class with debug, info, warn, error methods
  - Uses structured JSON logging with correlation IDs
  - Already configured with appropriate log levels (debug in dev, info in prod)
  - Will be used to understand the current log structure

- **src/lib/logger/types.ts** - TypeScript type definitions for logging
  - Defines LogContext, ErrorContext, APICallContext, WorkflowContext
  - Contains NextJSErrorContext for Next.js-specific errors
  - Important for understanding the structured log format

- **src/lib/logger/correlation.ts** - Correlation ID management
  - Implements AsyncLocalStorage for request tracking
  - Generates correlation IDs in format `req_<timestamp>_<random>`
  - Used to understand correlation ID patterns for filtering

- **src/lib/db/client.ts** - Database client with logging examples
  - Shows real-world usage of logger.info() and logger.error()
  - Examples: "Connecting to local database", "SQLite WAL mode enabled"
  - Demonstrates the types of logs we want to keep

- **src/app/api/competitors/route.ts** - API route with logging patterns
  - Shows typical API logging: "GET /api/competitors - Fetching all competitors"
  - Examples of validation error logging
  - Demonstrates correlation ID usage in request flows

- **package.json** - Project configuration
  - Shows `dev` script runs `next dev --turbopack`
  - Shows `dev:debug` script sets `LOG_LEVEL=debug`
  - Will inform where to integrate the log formatter

- **scripts/sh/start.sh** - Start script
  - Currently just runs `pnpm dev`
  - Will be modified to pipe output through the log formatter

### New Files

- **src/lib/logger/formatter.ts** - Core log formatter utility
  - Parse raw log strings (JSON and plain text)
  - Filter by log level (ERROR, WARN, INFO, exclude DEBUG)
  - Remove ANSI color codes
  - Extract and format timestamps consistently
  - Identify and filter Next.js compilation messages
  - Detect slow requests (>5s)
  - Format output with consistent structure

- **scripts/format-logs.ts** - CLI script to format logs
  - Read stdin stream (piped from next dev)
  - Process logs line-by-line using the formatter
  - Output formatted logs to stdout
  - Buffer related logs for grouping
  - Handle both JSON and plain text log formats

- **scripts/sh/dev-formatted.sh** - Development script with formatted logs
  - Run `pnpm dev` and pipe through `tsx scripts/format-logs.ts`
  - Provide as an alternative to the standard dev script

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create the Core Log Formatter Utility
- Create `src/lib/logger/formatter.ts` with the following functions:
  - `parseLogLine(line: string)` - Parse JSON or plain text log line into structured format
  - `shouldIncludeLog(parsedLog)` - Determine if log should be included based on filtering rules
  - `formatTimestamp(timestamp)` - Convert to [HH:MM:SS] format
  - `formatLogLevel(level)` - Convert to uppercase [ERROR], [WARN], [INFO]
  - `removeAnsiCodes(text)` - Strip ANSI color codes from text
  - `formatLogOutput(parsedLog)` - Format the final output string
  - `isCompilationMessage(message)` - Detect Next.js compilation messages
  - `isRoutineRequest(message, status)` - Detect successful routine HTTP requests
  - `isDebugLog(level, message)` - Determine if it's a debug log to exclude
- Export TypeScript types: `ParsedLog`, `FormatterOptions`
- Add comprehensive JSDoc comments for each function
- Handle edge cases: malformed JSON, missing fields, null values

### Step 2: Create the CLI Log Formatter Script
- Create `scripts/format-logs.ts` that:
  - Imports readline to read stdin line-by-line
  - Uses the formatter functions from `src/lib/logger/formatter.ts`
  - Buffers logs to group related operations (same correlationId or within 100ms)
  - Adds blank lines between different operations for readability
  - Handles process signals (SIGINT, SIGTERM) gracefully
  - Writes formatted output to stdout
- Add error handling for stream errors
- Add comments explaining the buffering and grouping logic

### Step 3: Create Development Script with Formatted Logs
- Create `scripts/sh/dev-formatted.sh`:
  - Run `pnpm dev | tsx scripts/format-logs.ts`
  - Make script executable with proper shebang
  - Add comments explaining the pipe behavior
- Add new npm script to `package.json`:
  - `"dev:formatted": "sh scripts/sh/dev-formatted.sh"` - Run dev with formatted logs
- Update `scripts/sh/start.sh` to optionally use formatted logs via environment variable

### Step 4: Add Formatter Configuration Options
- Extend `src/lib/logger/formatter.ts` with `FormatterOptions` interface:
  - `showDebug: boolean` - Include DEBUG logs (default: false)
  - `showCorrelationIds: boolean` - Show correlation IDs (default: false, true for errors)
  - `slowRequestThreshold: number` - Threshold in ms for slow requests (default: 5000)
  - `includeCompilation: boolean` - Include compilation messages (default: false)
  - `includeRoutineRequests: boolean` - Include 200 status requests (default: false)
- Modify `scripts/format-logs.ts` to accept CLI flags:
  - `--debug` - Enable debug logs
  - `--correlation-ids` - Show all correlation IDs
  - `--include-compilation` - Show compilation messages
  - `--slow-threshold=N` - Set slow request threshold in ms
- Update the formatter to respect these options

### Step 5: Add Examples and Documentation
- Create `src/lib/logger/formatter.test.examples.ts` with example inputs and outputs:
  - Raw Next.js compilation log → filtered out
  - Structured JSON error log → formatted ERROR output
  - Database connection log → formatted INFO output
  - HTTP GET 200 request → filtered out
  - HTTP POST 500 error → formatted ERROR with correlation ID
  - Slow request (>5s) → formatted WARN output
- Add JSDoc examples to each formatter function
- Document the filtering rules in comments

### Step 6: Test the Log Formatter
- Run `pnpm dev:formatted` to start the development server with formatted logs
- Verify the following scenarios:
  - Compilation messages are filtered out
  - Database connection messages appear as [INFO]
  - API errors appear as [ERROR] with proper formatting
  - Successful GET requests are filtered out
  - Timestamps are consistently formatted as [HH:MM:SS]
  - Related logs are grouped together with blank lines between operations
  - ANSI color codes are removed
  - Correlation IDs appear only with errors (not routine logs)
- Test with `LOG_LEVEL=debug pnpm dev:formatted` to ensure DEBUG logs are filtered
- Test with `pnpm dev:formatted -- --debug` to ensure debug flag works

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compilation with no errors
- `pnpm lint` - Verify ESLint passes with no errors
- `pnpm dev:formatted` - Start dev server with formatted logs and verify output is readable
- `pnpm build` - Verify production build succeeds
- Manual verification: Test various scenarios (errors, warnings, info logs, compilation, requests) appear correctly formatted

## Notes

### Log Format Examples

**Input (Raw Pino JSON):**
```json
{"level":"info","time":"2025-10-12T11:21:23.456Z","pid":12345,"hostname":"localhost","msg":"Connecting to local database: file:./dev.db","correlationId":"req_1728734483456_abc123"}
```

**Output (Formatted):**
```
[11:21:23] [INFO] Connecting to local database: file:./dev.db
```

**Input (Next.js Compilation):**
```
 ✓ Compiled /api/competitors in 234ms
```

**Output:**
```
(filtered out - no output)
```

**Input (Error with Correlation ID):**
```json
{"level":"error","time":"2025-10-12T11:22:15.789Z","msg":"Failed to fetch ads for competitor xyz","correlationId":"req_1728734535789_def456","error":{"message":"Connection timeout after 30s"}}
```

**Output (Formatted):**
```
[11:22:15] [ERROR] Failed to fetch ads for competitor xyz [req_1728734535789_def456]
[11:22:15] [ERROR] Details: Connection timeout after 30s
```

### Implementation Considerations

1. **Performance**: Process logs line-by-line to avoid memory issues with large log volumes
2. **Buffering**: Group logs by correlation ID or time window (100ms) before outputting
3. **Stream Handling**: Ensure stdout writes are non-blocking to avoid backpressure
4. **Error Handling**: Don't crash the formatter on malformed logs - output them raw
5. **ANSI Codes**: Use regex `/\x1b\[[0-9;]*m/g` to remove color codes
6. **Timestamp Parsing**: Handle both ISO 8601 and Unix timestamps
7. **Log Level Mapping**: Map Pino numeric levels (10=trace, 20=debug, 30=info, 40=warn, 50=error) to string labels
8. **Next.js Detection**: Look for patterns like "✓ Compiled", "○ Compiling", "⚠" symbols
9. **Request Detection**: Parse log messages for HTTP methods (GET, POST, etc.) and status codes
10. **Grouping Logic**: Insert blank line when correlation ID changes or time gap > 1 second

### Alternative Approach (Not Recommended)
Instead of a separate formatter script, we could modify the Pino logger configuration to use a custom transport. However, this would:
- Require adding pino-pretty or similar (which has Next.js compatibility issues)
- Make the logger more complex and harder to debug
- Not allow toggling formatted output on/off easily

The CLI script approach is cleaner and more flexible for development workflows.
