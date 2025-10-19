# Chore: Add comprehensive Next.js error logging and error boundary infrastructure

## Chore Description

Implement a comprehensive error logging and error boundary infrastructure for the Next.js application to capture, log, and handle all types of errors including React rendering errors, Next.js-specific errors (hydration mismatches, SSR errors), runtime errors, API route errors, and uncaught exceptions. The system will integrate with the existing pino logger infrastructure to provide structured JSON logging with correlation IDs, error metadata, and actionable debugging information.

The implementation includes:
1. Enhanced React error boundaries with logger integration and recovery options
2. Next.js error pages (error.tsx, global-error.tsx) for app-wide error handling
3. Global error handlers for uncaught exceptions and unhandled promise rejections
4. Console error/warning interceptors for comprehensive logging
5. Extended error context types for Next.js-specific metadata
6. API route error handling middleware
7. Hydration error detection and logging

## Relevant Files

### Existing Files to Modify

- **src/lib/logger/types.ts** - Extend error context types to include Next.js-specific metadata (hydration errors, component tree, browser/server environment, page routes, severity levels)

- **src/components/ErrorBoundary.tsx** - Enhance existing error boundary with improved logging, correlation ID support, and better fallback UI with recovery options

- **src/app/layout.tsx** - Wrap the entire app with ErrorBoundary and add client-side global error handlers

- **src/app/dashboard/layout.tsx** - Add ErrorBoundary for dashboard-specific error handling

- **src/lib/logger.ts** - Add helper functions for error severity classification and enhanced error logging

### New Files to Create

- **src/lib/logger/console-interceptor.ts** - Client-side console error/warning interceptor that logs to the pino logger

- **src/lib/logger/global-error-handler.ts** - Client-side global error handler for window.onerror and window.onunhandledrejection

- **src/lib/logger/hydration-error-detector.ts** - Specialized detector and logger for Next.js hydration errors

- **src/middleware.ts** - Next.js middleware to add correlation IDs to all requests and handle errors

- **src/app/error.tsx** - Next.js error boundary for catching errors in nested routes

- **src/app/global-error.tsx** - Root-level error boundary for catching all errors (including layout errors)

- **src/app/api/[...route]/error-handler.ts** - Generic API route error handler utility (to be imported in API routes)

- **src/components/ErrorBoundaryProvider.tsx** - Client component wrapper to initialize global error handlers

## Step by Step Tasks

### Step 1: Extend Error Context Types with Next.js Metadata

- Open `src/lib/logger/types.ts`
- Add new `NextJSErrorContext` interface extending `ErrorContext` with:
  - `severity?: 'critical' | 'error' | 'warning'` - Error severity level
  - `isHydrationError?: boolean` - Flag for hydration mismatches
  - `hydrationDetails?: { expected: string; received: string }` - Hydration error specifics
  - `componentTree?: string[]` - Component hierarchy when error occurred
  - `environment?: 'client' | 'server' | 'edge'` - Execution environment
  - `pageRoute?: string` - Current page route
  - `pageParams?: Record<string, string>` - Route parameters
  - `isSSRError?: boolean` - Flag for server-side rendering errors
  - `isBuildError?: boolean` - Flag for build-time errors
  - `userAgent?: string` - Browser user agent
  - `browserInfo?: { name: string; version: string }` - Browser details
- Export the new interface

### Step 2: Add Error Severity Classification Helpers

- Open `src/lib/logger.ts`
- Add `classifyErrorSeverity(error: Error): 'critical' | 'error' | 'warning'` function that:
  - Returns 'critical' for unhandled promise rejections, syntax errors, ReferenceErrors
  - Returns 'error' for standard errors, TypeErrors, network errors
  - Returns 'warning' for validation errors, deprecation warnings
- Add `isHydrationError(error: Error): boolean` function that:
  - Checks error message for hydration-related keywords (e.g., "Hydration failed", "Text content does not match")
  - Returns true if hydration error detected
- Add `extractHydrationDetails(error: Error): { expected: string; received: string } | null` function that:
  - Parses error message to extract expected vs received content
  - Returns null if not a hydration error
- Add `logNextJSError(message: string, error: Error, context?: Partial<NextJSErrorContext>)` function that:
  - Automatically classifies error severity
  - Detects hydration errors and extracts details
  - Enriches context with environment info
  - Logs using appropriate severity level

### Step 3: Create Next.js Middleware for Correlation IDs

- Create `src/middleware.ts` file
- Import `correlationIdStore, generateCorrelationId` from `@/lib/logger/correlation`
- Import `NextResponse` from `next/server`
- Export middleware function that:
  - Generates a correlation ID for each request
  - Runs the request within `correlationIdStore.run(correlationId, ...)`
  - Adds `X-Correlation-Id` header to response
  - Handles any middleware-level errors and logs them
- Export config matcher to include all app routes: `matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']`

### Step 4: Create Hydration Error Detector

- Create `src/lib/logger/hydration-error-detector.ts` file
- Export `setupHydrationErrorDetection()` function that:
  - Only runs on client-side (check `typeof window !== 'undefined'`)
  - Listens for React hydration errors via error events
  - Detects hydration errors from error messages
  - Logs hydration errors with full context using `logNextJSError`
  - Tracks whether hydration errors have been logged to avoid duplicates

### Step 5: Create Console Error/Warning Interceptor

- Create `src/lib/logger/console-interceptor.ts` file
- Store original console.error and console.warn functions
- Export `setupConsoleInterceptor()` function that:
  - Only runs on client-side
  - Overrides `console.error` to also log through pino logger with error level
  - Overrides `console.warn` to also log through pino logger with warn level
  - Preserves original console behavior (call original functions)
  - Formats console arguments into structured log context
  - Filters out excessive Next.js internal warnings if needed (make configurable)
- Export `restoreConsole()` function to restore original console methods

### Step 6: Create Global Error Handler

- Create `src/lib/logger/global-error-handler.ts` file
- Export `setupGlobalErrorHandlers()` function that:
  - Only runs on client-side
  - Sets up `window.onerror` handler that:
    - Logs uncaught JavaScript errors with full stack trace
    - Captures error message, filename, line number, column number
    - Uses `logNextJSError` with severity classification
    - Preserves default error behavior (doesn't prevent error from propagating)
  - Sets up `window.onunhandledrejection` handler that:
    - Logs unhandled promise rejections
    - Extracts reason/error from the event
    - Uses `logNextJSError` with 'critical' severity
    - Captures promise information if available
  - Tracks initialization to prevent duplicate setup

### Step 7: Create Error Boundary Provider

- Create `src/components/ErrorBoundaryProvider.tsx` file as a 'use client' component
- Component receives `children: React.ReactNode` prop
- In `useEffect` (runs once on mount):
  - Call `setupGlobalErrorHandlers()`
  - Call `setupConsoleInterceptor()`
  - Call `setupHydrationErrorDetection()`
- Return cleanup function in `useEffect` that calls `restoreConsole()`
- Render `children` directly (this is just a setup component)
- Export the component

### Step 8: Enhance ErrorBoundary Component

- Open `src/components/ErrorBoundary.tsx`
- Update imports to include `NextJSErrorContext` and new logger helpers
- Modify `componentDidCatch` to:
  - Use `logNextJSError` instead of direct `errorLogger.error`
  - Detect if error is hydration error and add flag to context
  - Extract component tree from `errorInfo.componentStack`
  - Add page route using `window.location.pathname` (client-side only)
  - Add user agent and browser info from `navigator.userAgent`
  - Include correlation ID from store
- Update `DefaultErrorFallback` component to:
  - Show different messages for hydration errors vs regular errors
  - Add "Clear Cache & Reload" button for hydration errors (calls `window.location.reload(true)`)
  - Improve styling and make more user-friendly
  - Show correlation ID in development mode for easier debugging
- Add prop to accept custom error handler callback: `onError?: (error: Error, errorInfo: React.ErrorInfo) => void`

### Step 9: Create Next.js Error Page Components

- Create `src/app/error.tsx` file as a 'use client' component:
  - Accept `error: Error` and `reset: () => void` props (Next.js convention)
  - Log error using `logNextJSError` with context (route, digest if available)
  - Display user-friendly error UI similar to `DefaultErrorFallback`
  - Provide "Try Again" button that calls `reset()`
  - Provide "Go Home" button that navigates to `/`
  - Show error details in development mode
- Create `src/app/global-error.tsx` file as a 'use client' component:
  - Must include `<html>` and `<body>` tags (Next.js requirement for global-error)
  - Accept `error: Error` and `reset: () => void` props
  - Log critical errors using `logNextJSError` with 'critical' severity
  - Display minimal error UI (since this catches layout errors)
  - Provide "Reload Application" button

### Step 10: Create API Route Error Handler Utility

- Create `src/app/api/error-handler.ts` file (or `src/lib/api-error-handler.ts`)
- Export `handleApiError(error: unknown, request: Request): Response` function that:
  - Determines if error is operational (expected) or programmer error
  - Logs error using logger with request context (method, URL, headers, correlation ID)
  - Returns appropriate HTTP error response (status code + JSON error body)
  - Sanitizes error messages in production (don't leak internal details)
  - Returns 500 for unexpected errors, specific codes for known errors (400, 401, 404, etc.)
- Export `withErrorHandling(handler: Function)` higher-order function that:
  - Wraps API route handlers with try-catch
  - Calls `handleApiError` on any caught errors
  - Preserves request/response typing

### Step 11: Update Root Layout with Error Infrastructure

- Open `src/app/layout.tsx`
- Import `ErrorBoundaryProvider` component
- Wrap the `CopilotKit` provider with `ErrorBoundaryProvider`:
  ```tsx
  <ErrorBoundaryProvider>
    <CopilotKit ...>
      {children}
    </CopilotKit>
  </ErrorBoundaryProvider>
  ```
- This ensures global error handlers are set up for all pages

### Step 12: Update Dashboard Layout with Error Boundary

- Open `src/app/dashboard/layout.tsx`
- Import `ErrorBoundary` component
- Wrap the dashboard content with `ErrorBoundary`:
  ```tsx
  <ErrorBoundary>
    <CompetitorProvider>
      <div className="p-6">{children}</div>
    </CompetitorProvider>
  </ErrorBoundary>
  ```
- This provides dashboard-specific error handling

### Step 13: Update API Routes with Error Handling

- Open `src/app/api/copilotkit/route.ts`
- Import `handleApiError` from the error handler utility
- Wrap the POST function body in try-catch:
  ```ts
  export const POST = async (req: NextRequest) => {
    try {
      // existing code
    } catch (error) {
      return handleApiError(error, req);
    }
  };
  ```
- Apply same pattern to `src/app/api/scrape-google-ads/route.ts`

### Step 14: Add Type Exports and Documentation

- Open `src/lib/logger.ts`
- Export `NextJSErrorContext` type for external use
- Add JSDoc comments to new functions explaining parameters and return values
- Add usage examples in comments

### Step 15: Test Error Logging Infrastructure

- Run the development server: `pnpm dev`
- Test React rendering errors:
  - Temporarily throw error in a component to trigger ErrorBoundary
  - Verify error is logged with correlation ID, component stack, and context
  - Check that fallback UI displays correctly
  - Test "Try Again" and "Reload Page" buttons work
- Test hydration errors (if any exist):
  - Verify hydration errors are detected and logged with special flag
  - Check hydration details are extracted correctly
- Test console errors:
  - Call `console.error("test error")` in browser console
  - Verify it's logged through pino logger
- Test global error handlers:
  - Trigger uncaught error: `throw new Error("test")`
  - Trigger unhandled rejection: `Promise.reject("test")`
  - Verify both are logged with appropriate severity
- Test API route errors:
  - Make request to API route and trigger error
  - Verify error response and logging includes correlation ID
- Check logs in terminal for proper JSON structure

### Step 16: Run Validation Commands

- Execute all validation commands to ensure zero regressions
- Fix any TypeScript errors or build issues
- Ensure all tests pass

## Validation Commands

Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type check all TypeScript files for errors
- `pnpm lint` - Run ESLint to check for code quality issues
- `pnpm build` - Build the application for production to catch build-time errors
- `pnpm dev` - Start development server and manually test error scenarios (React errors, console errors, API errors)

## Notes

### Environment Considerations

- **Client vs Server**: Many error handlers only run on client-side (`typeof window !== 'undefined'`). Ensure proper environment checks.
- **Correlation IDs**: Middleware provides correlation IDs for API routes, but client-side errors may not have correlation IDs unless manually set. Consider generating client-side correlation IDs for non-API errors.
- **AsyncLocalStorage**: Only available on server-side (Node.js). Client-side errors won't have automatic correlation ID propagation.

### Next.js 15 Specifics

- Next.js 15 uses App Router, so we need `error.tsx` and `global-error.tsx` files (not `_error.tsx` from Pages Router)
- `global-error.tsx` must include `<html>` and `<body>` tags
- Error boundaries in Next.js 15 only catch client-side errors; server component errors are caught by error.tsx
- Hydration errors are common in Next.js and need special handling

### Security Considerations

- **Sanitize Error Messages**: Don't expose sensitive information in error messages sent to client
- **Redact Sensitive Data**: Ensure headers, bodies, and URLs are sanitized before logging (already implemented in logger)
- **Correlation ID in Response**: Safe to expose correlation ID in response headers for debugging, but don't expose internal error details

### Performance Considerations

- **Console Interception**: Minimal overhead, but avoid logging in tight loops
- **Error Logging**: Pino is fast, but don't log the same error multiple times
- **Hydration Error Detection**: Use flag to track if already logged to avoid duplicates

### Future Enhancements

- Integrate with external error tracking services (Sentry, Rollbar, LogRocket)
- Add error retry logic with exponential backoff
- Implement error rate limiting to prevent log flooding
- Add client-side error buffering and batching for offline scenarios
- Create error analytics dashboard showing error trends and patterns
- Add source map support for better stack traces in production

### Testing Strategy

Since there are no automated tests in the project yet, manual testing is required:

1. **React Error Boundary**: Temporarily throw error in component
2. **Hydration Error**: Create SSR/client mismatch (e.g., render different content on server vs client)
3. **Console Error**: Use browser console to call console.error()
4. **Global Error**: Execute `throw new Error("test")` in browser console
5. **Unhandled Rejection**: Execute `Promise.reject(new Error("test"))` in browser console
6. **API Error**: Modify API route to throw error and make request
7. **Build Error**: Check build logs for any errors during `pnpm build`

### Developer Experience

- All errors will be logged with correlation IDs for easy tracking across systems
- Development mode shows full error details and stack traces
- Production mode shows user-friendly messages while logging full details server-side
- Error boundaries prevent entire app crash and provide recovery options
- Correlation IDs in response headers help developers debug issues

### Integration with Existing Logger

The implementation fully integrates with the existing pino logger infrastructure:
- Uses existing `logger` instance from `@/lib/logger`
- Leverages existing `correlationIdStore` for request tracking
- Uses existing sanitization functions for headers/bodies/URLs
- Extends existing `ErrorContext` type instead of creating new logging system
- Maintains existing log level configuration (LOG_LEVEL env var)
