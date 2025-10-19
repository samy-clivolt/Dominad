# Chore: Simplify Logging Output

## Chore Description
The current logging output in the Dominad application is excessively verbose and difficult to read during development. The JSON-formatted logs from Pino contain too much redundant information (hostname, pid, environment, userId, etc.) making it hard to quickly identify important events. The goal is to simplify the logging output to make it more readable and focused, while keeping the detailed structured logging available when needed.

Current issues:
- JSON format is hard to read in the terminal
- Too many fields (hostname, pid, environment) that aren't needed during development
- Duplicate log entries for similar operations
- Excessive detail for routine operations
- Client error warnings are overly formatted with ASCII boxes

## Relevant Files
Use these files to resolve the chore:

- `/src/lib/logger.ts` - Main logger configuration using Pino. This is where we'll add a development-friendly formatter.
- `/src/lib/logger/formatter.ts` - Contains log formatting utilities. We can enhance this to provide better terminal output.
- `/src/app/api/log-client-error/route.ts` - Handles client error logging with excessive ASCII formatting that needs simplification.
- `.env.example` - Contains LOG_LEVEL configuration. We'll add new environment variables for controlling output format.
- `package.json` - Scripts section where we'll add new development commands with different logging modes.

### New Files
- `/src/lib/logger/dev-formatter.ts` - New file for development-friendly log formatting that will convert JSON logs to simple, readable terminal output.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create Development Formatter Module
- Create `/src/lib/logger/dev-formatter.ts` with a simple, human-readable formatter
- Implement functions to:
  - Convert JSON logs to single-line format: `[HH:MM:SS] [LEVEL] Message - Context`
  - Filter out unnecessary fields (hostname, pid, environment)
  - Simplify HTTP request logs to: `[HH:MM:SS] GET /api/path 200 (123ms)`
  - Group related log entries to reduce duplication
  - Use color coding for different log levels (optional, can be disabled)

### 2. Update Main Logger Configuration
- Modify `/src/lib/logger.ts` to:
  - Check for new environment variable `LOG_FORMAT` (values: 'json' | 'dev')
  - When `LOG_FORMAT=dev`, use the new development formatter
  - Keep JSON format as default for production
  - Add option to control which fields are included in logs via `LOG_FIELDS` environment variable

### 3. Simplify Client Error Logging
- Update `/src/app/api/log-client-error/route.ts` to:
  - Remove ASCII box formatting in development mode
  - Use simple one-line format: `[HH:MM:SS] [CLIENT-ERROR] Type: message`
  - Keep detailed formatting only when `LOG_FORMAT=json`
  - Reduce verbosity of warning messages

### 4. Enhance Log Filtering
- Update `/src/lib/logger/formatter.ts` to:
  - Add more aggressive filtering for routine operations
  - Group consecutive similar log entries (e.g., multiple API calls to same endpoint)
  - Add option to hide database connection logs
  - Filter out repetitive "Fetching" and "Found" messages for same operations

### 5. Add Environment Configuration
- Update `.env.example` to include:
  - `LOG_FORMAT=dev` - Use simplified development format
  - `LOG_FIELDS=message,method,status,duration` - Control which fields to show
  - `LOG_SHOW_DUPLICATES=false` - Hide duplicate log entries
  - `LOG_GROUP_REQUESTS=true` - Group similar API requests

### 6. Create Development Scripts
- Update `package.json` to add new scripts:
  - `dev:quiet` - Minimal logging (only warnings and errors)
  - `dev:simple` - Simple formatted logging (new dev formatter)
  - `dev:verbose` - Current detailed JSON logging
  - Update existing `dev` script to use simple format by default

### 7. Implement Smart Log Grouping
- In the development formatter, implement logic to:
  - Detect repeated API calls to same endpoint and show count instead
  - Combine multiple "Fetching" logs into one summary
  - Show database queries as a single line with execution time
  - Group compilation messages from Next.js

### 8. Add Request Summary Mode
- Create option to show only request summaries:
  - Instead of multiple logs per request, show: `GET /api/competitors → 200 (524ms) [8 competitors found]`
  - Hide intermediate "Fetching" and "Found" logs
  - Show only the final result with key metrics

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Run with new simple format, verify readable output with single-line logs
- `pnpm dev:verbose` - Run with original JSON format, verify all detailed logs still work
- `pnpm dev:quiet` - Run with minimal logging, verify only errors/warnings appear
- Navigate to `/dashboard/competitors/[id]` - Verify simplified API request logging
- Trigger a client error - Verify simplified error output without ASCII boxes
- `LOG_FORMAT=json pnpm dev` - Verify JSON format still works via environment variable
- `pnpm build` - Verify build completes without errors
- Check that production logging (when NODE_ENV=production) still uses JSON format

## Notes
- The goal is to improve developer experience without breaking production logging
- All changes should be backward compatible - JSON format must remain available
- The simplified format is only for local development, not for production
- Consider using chalk or similar library for color coding, but make it optional
- Group related logs to reduce noise (e.g., all database operations for one request)
- Keep correlation IDs available but hidden by default in dev mode
- Ensure that important errors and warnings remain highly visible
- The new formatter should be fast and not impact application performance
- Consider caching formatted strings for repeated log patterns