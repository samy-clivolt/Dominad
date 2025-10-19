# Chore: Implement Client-Side Error Logging to Server Console

## Chore Description
Implement a comprehensive client-side logging system that captures all React errors (hydration errors, component errors, warnings) from the browser and displays them in a formatted and readable way in the Next.js development server console (terminal). The system must:

1. Capture all React hydration errors and display them in the server console
2. Capture all React warnings (such as nested button warnings, prop type warnings, etc.)
3. Format and display errors in a readable, structured format in the development server terminal
4. Include full stack traces and contextual information for each error
5. Integrate seamlessly with the existing logging infrastructure in `src/lib/logger/`
6. Work automatically when the development server is started with `/start`
7. Ensure the 4 current browser errors (including nested button errors) are captured and visible in the terminal

The solution involves creating a client-to-server error reporting mechanism using a Next.js API route that receives error logs from the browser and outputs them to the server console using the existing Pino logger infrastructure.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

- **`src/lib/logger/console-interceptor.ts`** (lines 1-221)
  - Currently intercepts `console.error` and `console.warn` on the client-side
  - Logs through the browser's Pino logger instance
  - **Needs modification**: Add functionality to send captured errors to server API route for server-side logging
  - The interceptor already captures console errors/warnings, we just need to forward them to the server

- **`src/lib/logger/hydration-error-detector.ts`** (lines 1-156)
  - Currently detects hydration errors using event listeners
  - Logs hydration errors through the client-side logger
  - **Needs modification**: Add functionality to send hydration errors to server API route
  - Already has deduplication logic with `loggedErrors` Set

- **`src/lib/logger/global-error-handler.ts`** (lines 1-174)
  - Sets up global handlers for `window.onerror` and `window.onunhandledrejection`
  - Currently logs uncaught errors through client-side logger
  - **Needs modification**: Add functionality to send uncaught errors to server API route
  - Already has deduplication logic

- **`src/components/ErrorBoundary.tsx`** (lines 1-241)
  - React Error Boundary component that catches component errors
  - Logs errors through `logNextJSError` with full context
  - **Needs modification**: Add functionality to send React component errors to server API route
  - Already extracts componentTree, browserInfo, and other useful context

- **`src/lib/logger.ts`** (lines 1-384)
  - Main logger module with Pino configuration
  - Contains `logNextJSError` function for Next.js-specific errors
  - **Needs modification**: Add a new function `sendErrorToServer` that POSTs errors to the API route
  - Already has sanitization utilities and structured logging

### New Files to Create

- **`src/app/api/log-client-error/route.ts`**
  - New API route handler to receive client-side errors
  - Accepts POST requests with error payloads from the browser
  - Logs errors to server console using the server-side Pino logger
  - Formats errors in a readable, structured way for terminal output
  - Returns 200 OK response (errors should not fail the client)
  - Uses existing error handling utilities from `src/lib/api-error-handler.ts`

- **`src/lib/logger/client-to-server-reporter.ts`**
  - New utility module for sending client-side errors to the server
  - Exports `sendErrorToServer(errorData)` function
  - Handles HTTP POST to `/api/log-client-error`
  - Includes retry logic (1 retry on failure)
  - Silently fails if server request fails (don't log errors about logging)
  - Batches multiple errors if they occur in quick succession (debouncing)
  - Works only in development mode to avoid production overhead

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create the Client-to-Server Error Reporter Utility

Create a new utility module that handles sending client-side errors to the server API:

- Create `src/lib/logger/client-to-server-reporter.ts`
- Implement `sendErrorToServer(errorPayload)` function that:
  - Only runs in development mode (`process.env.NODE_ENV === 'development'`)
  - Only runs on the client-side (`typeof window !== 'undefined'`)
  - Makes a POST request to `/api/log-client-error` with the error payload
  - Includes retry logic (1 retry with 500ms delay on failure)
  - Silently catches and ignores failures (don't log errors about logging)
  - Uses `fetch` with proper error handling
- Implement debouncing/batching mechanism to avoid overwhelming the server:
  - Queue errors in a local array
  - Flush the queue every 100ms or when it reaches 10 errors
  - Send batched errors in a single request
- Export interface `ClientErrorPayload` for TypeScript type safety

### 2. Create the Server-Side API Route Handler

Create the API route that receives client errors and logs them to the server console:

- Create `src/app/api/log-client-error/route.ts`
- Implement `POST` handler that:
  - Accepts an array of error payloads from the client
  - Validates the payload structure
  - Logs each error using the server-side Pino logger
  - Uses appropriate log levels (error, warn) based on error severity
  - Formats errors with clear visual separators for terminal readability
  - Includes all contextual information (componentTree, stack traces, page route, etc.)
  - Returns a 200 status even if logging fails (don't break the client)
  - Uses `withErrorHandling` wrapper from `src/lib/api-error-handler.ts`
- Add special formatting for different error types:
  - Hydration errors: clearly labeled with 💧 emoji or "[HYDRATION ERROR]" prefix
  - React warnings: labeled with ⚠️ or "[REACT WARNING]" prefix
  - Console errors: labeled with 🔴 or "[CONSOLE ERROR]" prefix
  - Component errors: labeled with 🚨 or "[COMPONENT ERROR]" prefix

### 3. Update Console Interceptor to Send Errors to Server

Modify the console interceptor to forward captured errors to the server:

- Edit `src/lib/logger/console-interceptor.ts`
- Import `sendErrorToServer` from `client-to-server-reporter`
- In the `console.error` override (line 132):
  - After logging to client-side logger, call `sendErrorToServer` with error details
  - Include error message, stack trace, console arguments, page route, environment
- In the `console.warn` override (line 168):
  - After logging to client-side logger, call `sendErrorToServer` with warning details
  - Mark as `severity: 'warning'` to distinguish from errors
- Ensure existing behavior is preserved (still log to browser console and client logger)

### 4. Update Hydration Error Detector to Send Errors to Server

Modify the hydration error detector to forward detected errors to the server:

- Edit `src/lib/logger/hydration-error-detector.ts`
- Import `sendErrorToServer` from `client-to-server-reporter`
- In the `errorHandler` function (line 48):
  - After calling `logNextJSError`, call `sendErrorToServer` with hydration error details
  - Include all context: error message, stack, isHydrationError flag, page route, browser info
- In the `rejectionHandler` function (line 90):
  - After calling `logNextJSError`, call `sendErrorToServer` with promise rejection details
- Maintain existing deduplication logic (don't send duplicate errors)

### 5. Update Global Error Handler to Send Errors to Server

Modify the global error handler to forward uncaught errors to the server:

- Edit `src/lib/logger/global-error-handler.ts`
- Import `sendErrorToServer` from `client-to-server-reporter`
- In `window.onerror` handler (line 75):
  - After calling `logNextJSError`, call `sendErrorToServer` with uncaught error details
  - Include error source, line number, column number
- In `window.onunhandledrejection` handler (line 117):
  - After calling `logNextJSError`, call `sendErrorToServer` with rejection details
  - Mark as `severity: 'critical'`
- Preserve existing deduplication mechanism

### 6. Update Error Boundary to Send Errors to Server

Modify the React Error Boundary to forward component errors to the server:

- Edit `src/components/ErrorBoundary.tsx`
- Import `sendErrorToServer` from `@/lib/logger/client-to-server-reporter`
- In the `componentDidCatch` method (line 62):
  - After calling `logNextJSError`, call `sendErrorToServer` with component error details
  - Include componentTree, browserInfo, correlationId, and all other context
  - Mark error type as "component-error" for clear identification
- Ensure client-side behavior remains unchanged (still display error UI)

### 7. Test the Complete Error Logging Flow

Validate that all error types are captured and displayed in the server console:

- Start the development server using `/start` command
- Open the application in a browser
- Verify in the terminal that all 4 current browser errors are displayed:
  - Check for hydration errors with clear formatting
  - Check for nested button warnings
  - Check for any other React warnings
  - Check for any component errors
- Verify error format includes:
  - Error type prefix (HYDRATION ERROR, REACT WARNING, etc.)
  - Error message
  - Full stack trace
  - Page route and context
  - Component tree (for React errors)
  - Browser information
- Verify errors appear only once (deduplication works)
- Verify server terminal shows formatted, readable errors
- Test that production builds don't send errors to server (development-only feature)

### 8. Add Enhanced Terminal Formatting

Improve the visual presentation of errors in the terminal:

- Edit `src/app/api/log-client-error/route.ts`
- Add visual separators and formatting to make errors stand out in terminal:
  - Use Unicode box-drawing characters for borders
  - Add color-coded prefixes (if terminal supports it)
  - Group related information (error details, stack trace, context)
  - Add timestamps in a consistent format
- Consider adding summary statistics:
  - Track and display error count per page load
  - Show most common error types
- Ensure formatting works well with both light and dark terminal themes

### 9. Run Validation Commands

Execute all validation commands to ensure zero regressions:

- Run the development server and verify it starts without errors
- Check that the API route is accessible and responds correctly
- Verify all existing tests still pass
- Confirm no TypeScript compilation errors
- Test that browser console still shows errors (parallel logging)
- Verify server console shows all client-side errors

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start development server and verify it starts without errors (Ctrl+C to stop after verification)
- `pnpm build` - Build the application to check for TypeScript and compilation errors
- `pnpm lint` - Run ESLint to ensure code quality and no linting errors
- Manual testing: Open `http://localhost:3000` and verify the 4 browser errors appear in the server terminal
- Manual testing: Trigger different error types and verify they all appear in server console with proper formatting
- Manual testing: Verify `console.error()` and `console.warn()` calls from the browser appear in server terminal
- Manual testing: Verify React component errors are caught and logged to server console
- Manual testing: Verify hydration errors are clearly labeled and visible in server terminal

## Notes

### Key Design Decisions

1. **Development-Only Feature**: Error forwarding to server only works in development mode to avoid production overhead and potential security issues
2. **Fail-Silent Approach**: If the server request fails, we silently ignore it to prevent cascading errors about logging
3. **Batching for Performance**: Errors are batched and sent in groups to reduce HTTP overhead
4. **Dual Logging**: Errors are logged both in the browser console (for developer tools) and server console (for centralized viewing)
5. **Deduplication**: Maintain existing deduplication logic to prevent log spam from repeated errors
6. **Rich Context**: Include all available context (component tree, browser info, page route) to aid debugging

### Existing Infrastructure to Leverage

- **Pino Logger**: Already configured with JSON output and proper log levels
- **Error Classification**: Use existing `classifyErrorSeverity()` and `isHydrationError()` functions
- **Sanitization**: Use existing `sanitizeHeaders()` and `sanitizeBody()` for any sensitive data
- **Error Boundary Provider**: Already sets up all error handlers in `src/components/ErrorBoundaryProvider.tsx`

### Testing the Nested Button Warning

The user mentioned there's a nested button error currently showing in the browser. This is likely caused by:
- A `<button>` element nested inside another `<button>` element
- React's `validateDOMNesting` warning
- Common in component libraries when interactive elements are incorrectly composed

Once the logging system is in place, you'll see this warning clearly in the server console with the exact component stack trace showing where the nesting occurs.

### Expected Terminal Output Format

```
┌─────────────────────────────────────────────────────────────
│ 🔴 [CONSOLE ERROR] 2025-10-10 14:23:45
├─────────────────────────────────────────────────────────────
│ Message: Failed to load resource
│ Page: /dashboard/competitors
│ Browser: Chrome 129
│
│ Stack Trace:
│   at functionName (file.ts:123)
│   at Component (component.tsx:45)
│
│ Context:
│   environment: client
│   correlationId: req_1728567825000_abc123
└─────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────
│ 💧 [HYDRATION ERROR] 2025-10-10 14:23:46
├─────────────────────────────────────────────────────────────
│ Message: Text content does not match server-rendered HTML
│ Page: /dashboard
│ Expected: "Loading..."
│ Received: "Welcome"
│
│ Component Tree:
│   → App
│   → Layout
│   → DashboardPage
│   → CompetitorTable
│
│ Browser: Safari 18
└─────────────────────────────────────────────────────────────

┌─────────────────────────────────────────────────────────────
│ ⚠️  [REACT WARNING] 2025-10-10 14:23:47
├─────────────────────────────────────────────────────────────
│ Message: validateDOMNesting(...): <button> cannot appear as
│          a descendant of <button>
│ Page: /dashboard/competitors
│
│ Component Tree:
│   → CompetitorFormDialog
│   → DialogTrigger (button)
│   → Button (button) ← NESTED HERE
│
│ Browser: Chrome 129
└─────────────────────────────────────────────────────────────
```

### Performance Considerations

- Batching prevents excessive HTTP requests (max 1 request per 100ms)
- Request payload size is limited to prevent large transfers
- Server endpoint responds quickly (no complex processing)
- Only enabled in development to avoid production impact
- Deduplication prevents repeated errors from being sent multiple times

### Security Considerations

- Development-only feature (disabled in production)
- Sanitize any sensitive data before sending to server
- Use existing sanitization utilities from `src/lib/logger.ts`
- No authentication required (development server is local)
- Rate limiting on the API route to prevent abuse (10 requests per second max)
