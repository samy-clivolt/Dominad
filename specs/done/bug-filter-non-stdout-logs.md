# Bug: Filter Non-Standard Output Logs

## Bug Description
The application logs are cluttered with verbose DEBUG level logs from third-party libraries (CopilotKit, Mastra, Yoga GraphQL) that include extensive object dumps, internal library operations, and noisy implementation details. These logs make it difficult to find application-specific logs and overwhelm the terminal output. The desired behavior is to only show standard output logs (INFO, WARN, ERROR levels) from the application code itself, while filtering out DEBUG logs and internal library verbose output.

**Expected behavior**: Clean terminal output showing only application-level logs (user operations, API requests, database operations, errors) at INFO level and above.

**Actual behavior**: Terminal is flooded with DEBUG logs showing:
- GraphQL schema building processes
- CopilotKit internal runtime state with nested objects
- Yoga GraphQL processing steps
- Mastra agent initialization with full configuration dumps
- Component-level debug traces

## Problem Statement
The logging configuration needs to be updated to:
1. Filter out DEBUG level logs from third-party libraries (CopilotKit, Mastra, Yoga GraphQL)
2. Exclude verbose object dumps and internal library operations
3. Maintain application-level INFO, WARN, and ERROR logs for monitoring
4. Provide clean, actionable terminal output for developers

## Solution Statement
Update the logging configuration to set log level filters that:
1. Configure Mastra's ConsoleLogger to use "info" level minimum (filtering out "debug" logs)
2. Update the log formatter to exclude specific patterns from third-party libraries
3. Filter logs based on component names (e.g., "Yoga GraphQL", "CopilotResolver", "AGENT")
4. Ensure the application's pino logger respects the LOG_LEVEL environment variable
5. Update the console interceptor to filter noisy library logs on the client side

## Steps to Reproduce
1. Start the development server with `pnpm dev` or `pnpm dev:formatted`
2. Navigate to any page in the application (e.g., `/dashboard/competitors`)
3. Trigger any CopilotKit or agent interaction
4. Observe terminal output showing excessive DEBUG logs with verbose object dumps

## Root Cause Analysis
The root causes are:

1. **Mastra ConsoleLogger Configuration** (`src/mastra/index.ts:18-20`): The ConsoleLogger is created with `level: LOG_LEVEL`, which respects the environment variable, but the default LOG_LEVEL is "info". However, third-party libraries may be logging at debug level regardless.

2. **Missing Library-Specific Filters** (`src/lib/logger/formatter.ts`): The log formatter filters compilation messages and Next.js internals but does not filter verbose third-party library logs from CopilotKit, Mastra, or Yoga GraphQL.

3. **Console.log Usage in Libraries**: The example shows `console.log("[CopilotKit] Available agents:")` in `src/app/api/copilotkit/route.ts:25`, which bypasses the structured logger entirely.

4. **No Component-Based Filtering**: The formatter doesn't check for component names in log context to filter library-internal logs.

5. **Default Log Level**: When LOG_LEVEL is not explicitly set, both pino and Mastra default to logging everything including debug, but libraries may output even more verbose logs.

## Relevant Files
Use these files to fix the bug:

- `src/lib/logger/formatter.ts` - Contains log parsing and filtering logic. **Needs update** to add filters for third-party library patterns (CopilotKit, Mastra, Yoga GraphQL component logs, verbose object dumps).

- `src/mastra/index.ts` - Configures the Mastra instance with ConsoleLogger. **Already correctly configured** with LOG_LEVEL, but may need to ensure it's defaulting to "info" not "debug".

- `src/lib/logger.ts` - Configures the pino logger instance. **Already correctly configured** with LOG_LEVEL defaulting to "info".

- `src/app/api/copilotkit/route.ts` - Contains console.log usage that bypasses structured logging. **Needs update** to use structured logger or remove verbose debug statements.

- `src/lib/logger/console-interceptor.ts` - Intercepts console errors/warnings on client side. **Needs update** to filter library debug logs.

- `scripts/format-logs.ts` - CLI log formatter that pipes through the formatter utility. **No changes needed** - works correctly when formatter is updated.

- `package.json` - Contains script definitions. **May need update** to ensure dev scripts don't enable debug logging by default.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Update Log Formatter to Filter Third-Party Library Logs
- Add pattern detection for CopilotKit, Mastra, and Yoga GraphQL verbose logs
- Create `isLibraryDebugLog()` function to identify library-internal debug messages
- Add patterns for:
  - `[21:15:03.XXX] DEBUG:` timestamp-prefixed debug logs
  - Component-specific logs: `component: "Yoga GraphQL"`, `component: "CopilotResolver.*"`
  - Mastra agent initialization dumps with nested objects
  - GraphQL schema building/processing messages
- Update `shouldIncludeLog()` to filter these patterns
- Test that application INFO/WARN/ERROR logs are still included

### 2. Replace Console.log with Structured Logger
- Update `src/app/api/copilotkit/route.ts` to use structured logger instead of console.log
- Replace `console.log("[CopilotKit] Available agents:", ...)` with conditional debug logging
- Ensure this log only appears when LOG_LEVEL=debug is explicitly set

### 3. Update Console Interceptor Filter Patterns
- Add library debug patterns to console interceptor filtering logic
- Ensure client-side library logs don't flood the terminal
- Test that user-facing errors are still captured and reported

### 4. Verify Default Log Level Configuration
- Confirm `src/lib/logger.ts` defaults to "info" level (line 89)
- Confirm `src/mastra/index.ts` uses LOG_LEVEL with fallback to "info" (line 8)
- Ensure both loggers respect the LOG_LEVEL environment variable

### 5. Test Log Filtering in Development Mode
- Run `pnpm dev` and verify only INFO/WARN/ERROR application logs appear
- Navigate to `/dashboard/competitors` and verify no verbose library logs
- Trigger agent interactions and verify clean output
- Test with `LOG_LEVEL=debug pnpm dev` to ensure debug logs appear when explicitly requested

### 6. Test Formatted Log Output
- Run `pnpm dev:formatted` and verify formatted output is clean
- Verify error logs still appear with full context
- Check that slow request warnings still appear
- Ensure application-level INFO logs are readable and actionable

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm tsc` - Type check to ensure no TypeScript errors introduced
- `pnpm dev` - Start dev server and manually verify logs are clean (no verbose library logs)
- `pnpm dev:formatted` - Start dev server with formatted logs and verify output is clean
- `LOG_LEVEL=debug pnpm dev` - Verify debug logs appear when explicitly requested
- Manual test: Navigate to `/dashboard/competitors` and verify no DEBUG library logs appear
- Manual test: Trigger an error and verify it still appears in logs with full context
- Manual test: Check browser console to ensure client-side error reporting still works

## Notes
- The log formatter already has good infrastructure for filtering (compilation messages, Next.js internals). We're extending this pattern to filter third-party library verbose logs.
- The LOG_LEVEL environment variable is already being respected by both pino and Mastra loggers, so the primary fix is filtering output patterns.
- We should NOT remove the ability to see debug logs entirely - developers should be able to enable them with `LOG_LEVEL=debug` when needed for troubleshooting.
- The console.log in copilotkit route is already wrapped in a try-catch, suggesting it was added for debugging. It should be converted to conditional debug logging.
- Consider keeping library logs at DEBUG level in case they're needed for troubleshooting, but filter them by default to reduce noise.
