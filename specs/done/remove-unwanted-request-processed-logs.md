# Chore: Remove Unwanted Request Processed Logs

## Chore Description
Remove the verbose debug logs with `[??:??:??] [UNKNOWN]` timestamps that appear for every HTTP request. These logs show correlation IDs, HTTP methods, URLs, and user agents for all requests including routine ones like YouTube thumbnail fetches. The logs clutter the development console and provide no value during normal development workflow.

Example of unwanted logs:
```
[??:??:??] [UNKNOWN] {
[??:??:??] [UNKNOWN] correlationId: 'req_1760285129642_qje6z7h06w',
[??:??:??] [UNKNOWN] method: 'GET',
[??:??:??] [UNKNOWN] url: 'http://localhost:3000/api/youtube/thumbnail?videoId=BAGHgC4k1-0',
[??:??:??] [UNKNOWN] userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
[??:??:??] [UNKNOWN] environment: 'development'
[??:??:??] [UNKNOWN] } 'Request processed'
```

The issue occurs because:
1. The middleware logs every request at DEBUG level with full context
2. The log formatter is not properly filtering these debug logs
3. The logs appear with `[??:??:??] [UNKNOWN]` because they're being output in a non-standard format

## Relevant Files
Use these files to resolve the chore:

### Core Logging Files
- **`src/middleware.ts`** (lines 30-35) - Contains the debug log statement that generates the unwanted "Request processed" logs. This middleware runs on every HTTP request and logs detailed request information.
- **`src/lib/logger.ts`** (lines 88-111) - Pino logger configuration that sets the log level. Currently defaults to 'debug' in development which allows these verbose logs through.
- **`src/lib/logger/formatter.ts`** (lines 184-193, 297-327) - Log filtering logic in `isDebugLog()` and `shouldIncludeLog()` functions. These should filter debug logs but may not be working correctly for all log formats.

### Log Processing Scripts
- **`scripts/format-logs.ts`** (lines 125-146) - Main log formatting script that processes each log line and applies filters. It calls the formatter utility functions.
- **`scripts/sh/dev-formatted.sh`** (line 7) - Shell script that pipes `pnpm dev` output through the log formatter
- **`scripts/sh/start.sh`** (lines 5-9) - Entry point script that runs `dev:formatted` by default

### Configuration Files
- **`package.json`** - Contains the `dev:formatted` script definition that the start script uses
- **`.env`** or **`.env.local`** - May contain `LOG_LEVEL` environment variable override

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update Middleware Logging Level
- Change the middleware debug log from `logger.debug()` to be conditional or remove it entirely
- The "Request processed" log provides minimal value in development since we already see Next.js route logs
- Options:
  - **Option A (Recommended)**: Remove the debug log entirely from middleware (lines 30-35 in `src/middleware.ts`)
  - **Option B**: Change from `logger.debug()` to `logger.info()` only for non-GET requests or errors
  - **Option C**: Add an environment variable flag to control middleware logging verbosity

### Step 2: Set Default LOG_LEVEL to 'info' in Development
- Update the logger configuration in `src/lib/logger.ts` (line 90) to default to 'info' instead of 'debug' in development
- This prevents debug-level logs from appearing unless explicitly enabled with `LOG_LEVEL=debug`
- Change: `const logLevel = process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info');`
- To: `const logLevel = process.env.LOG_LEVEL || 'info';`

### Step 3: Improve Log Formatter Debug Filtering
- Verify that `isDebugLog()` function in `src/lib/logger/formatter.ts` correctly identifies debug logs in all formats (JSON and plain text)
- Ensure `shouldIncludeLog()` consistently filters out debug logs when `showDebug: false` (default)
- Add test case patterns for the specific middleware log format to ensure they're filtered

### Step 4: Update Log Formatter Default Options
- Verify that `DEFAULT_OPTIONS` in `src/lib/logger/formatter.ts` (lines 55-61) has `showDebug: false` (it already does)
- This ensures debug logs are hidden by default unless explicitly requested with `--debug` flag

### Step 5: Document LOG_LEVEL Environment Variable
- Update `README.md` or `.env.example` to document that `LOG_LEVEL=debug` can be set to see verbose debug logs
- Add a comment in the start script or package.json explaining how to enable debug logging

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `sh scripts/sh/start.sh` - Start the development server and verify no `[??:??:??] [UNKNOWN]` logs appear for routine requests
- `pnpm tsc --noEmit` - Verify no TypeScript compilation errors
- Visit `http://localhost:3000/dashboard/competitors/1` in browser and verify only INFO level logs appear (no debug logs with correlation IDs, methods, URLs)
- Check that important logs (errors, warnings, database operations) still appear correctly
- Verify the formatted log output shows clean `[HH:MM:SS] [INFO]` format for important events
- Test with `LOG_LEVEL=debug pnpm dev` to verify debug logs can still be enabled when needed

## Notes
- The `[??:??:??]` timestamp appears when the log formatter cannot parse the timestamp from the log line, likely because the logs are coming through in an unexpected format
- The `[UNKNOWN]` level indicates the formatter cannot determine the log level from the line format
- The root cause is that middleware debug logs are passing through the logger pipeline but the formatter is not correctly identifying them as debug logs to filter
- **Recommended approach**: Remove the middleware debug log entirely (Option A in Step 1) since Next.js already provides route logging and the correlation ID is still available in response headers for debugging
- Changing the default LOG_LEVEL to 'info' (Step 2) provides defense-in-depth to prevent future debug logs from cluttering output
- Users who need verbose request logging can still enable it with `LOG_LEVEL=debug` environment variable
