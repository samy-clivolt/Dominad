# Chore: Implement Comprehensive Logging Infrastructure

## Chore Description
Implement a comprehensive structured logging infrastructure for the Dominad application using Pino (lightweight, fast logging library for Node.js). The logging system will provide structured logging with multiple log levels (error, warn, info, debug), capture all errors with full context including stack traces, log workflow lifecycles, track external API calls, implement correlation IDs for request tracking, and set up log file rotation. This infrastructure will enable effective debugging, monitoring, and troubleshooting across the entire application.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Analyze/Modify

- **package.json** - Add pino and pino-pretty dependencies for structured logging
- **src/mastra/agents/index.ts** - Add logging to agent execution, memory operations, and tool calls
- **src/mastra/tools/index.ts** - Add logging to tool execution (setPlan, updatePlanProgress, completePlan)
- **src/app/api/copilotkit/route.ts** - Add logging to API route handler, agent initialization, and request/response lifecycle
- **src/lib/dashboard/workflow.ts** - Add logging to workflow validation and parameter creation
- **src/components/dashboard/WorkflowTriggerDialog.tsx** - Add logging to workflow submission and error handling
- **src/components/dashboard/CompetitorsTable.tsx** - Add logging to competitor operations if applicable
- **src/mastra/index.ts** - Add logging to Mastra initialization and configuration
- **tsconfig.json** - Verify configuration supports logger module resolution

### New Files to Create

- **src/lib/logger.ts** - Core logger utility with Pino configuration, log levels, and helper functions
- **src/lib/logger/correlation.ts** - Correlation ID management for request tracking across workflows
- **src/lib/logger/types.ts** - TypeScript types for log contexts, metadata, and correlation IDs
- **src/middleware.ts** - Next.js middleware for request-level logging and correlation ID injection
- **.env.example** - Add logging configuration environment variables
- **logs/.gitkeep** - Create logs directory (add to .gitignore except for .gitkeep)

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Install Logging Dependencies

- Run `pnpm add pino pino-pretty` to install Pino logging library and pretty printer
- Run `pnpm add -D @types/pino` if types are not included
- Verify dependencies are added to `package.json`
- Pino is chosen for its:
  - High performance (minimal overhead)
  - Structured JSON logging
  - Built-in support for log levels
  - Excellent TypeScript support
  - Child logger support for context propagation

### 2. Create Logger Type Definitions

- Create `src/lib/logger/types.ts` with:
  - `LogContext` interface for contextual metadata:
    - `correlationId?: string` - Unique ID to track request flows
    - `userId?: string` - User identifier if available
    - `taskId?: string` - Task or workflow identifier
    - `agentName?: string` - Name of the agent executing the operation
    - `toolName?: string` - Name of the tool being executed
    - `stepIndex?: number` - Current step in workflow/plan
    - `timestamp?: string` - ISO timestamp (added automatically by logger)
    - `environment?: string` - Environment (dev, staging, prod)
    - `[key: string]: any` - Allow additional custom fields
  - `ErrorContext` interface extending `LogContext`:
    - `error: Error | unknown` - Error object or value
    - `errorMessage: string` - Human-readable error message
    - `errorStack?: string` - Stack trace
    - `errorCode?: string` - Application-specific error code
    - `failedOperation?: string` - Description of operation that failed
  - `APICallContext` interface extending `LogContext`:
    - `method: string` - HTTP method (GET, POST, etc.)
    - `url: string` - API endpoint URL
    - `requestBody?: any` - Request payload (sanitized)
    - `responseStatus?: number` - HTTP status code
    - `responseBody?: any` - Response payload (sanitized)
    - `duration?: number` - Request duration in milliseconds
  - `WorkflowContext` interface extending `LogContext`:
    - `workflowName: string` - Name of the workflow
    - `workflowStatus: 'started' | 'in_progress' | 'completed' | 'failed' | 'blocked'`
    - `stepName?: string` - Current step name
    - `stepStatus?: string` - Current step status
    - `parameters?: Record<string, any>` - Workflow parameters
    - `result?: any` - Workflow result
- Export all types with comprehensive JSDoc comments

### 3. Create Correlation ID Management

- Create `src/lib/logger/correlation.ts` with:
  - `generateCorrelationId(): string` function:
    - Generate unique correlation IDs (UUIDs or nanoid)
    - Return format: `req_<timestamp>_<random>` for easy identification
  - `CorrelationIdStore` class using AsyncLocalStorage (Node.js built-in):
    - `run(correlationId: string, callback: () => void): void` - Run callback with correlation ID in context
    - `get(): string | undefined` - Get current correlation ID from async context
    - `set(correlationId: string): void` - Set correlation ID in current context
  - Export singleton instance `correlationIdStore`
  - Add JSDoc comments explaining usage patterns

### 4. Create Core Logger Utility

- Create `src/lib/logger.ts` with:
  - Import pino and pino-pretty
  - Configure Pino instance with:
    - `level`: Environment variable `LOG_LEVEL` or default to 'info'
    - `formatters`: Custom formatters for structured logging
    - `timestamp`: Include timestamps in ISO format
    - `base`: Include `pid`, `hostname` for process identification
    - `serializers`: Custom serializers for error objects
  - Development configuration:
    - Use `pino-pretty` for human-readable logs in development
    - Format: `[{time}] {level} {msg} {context}`
    - Colorize output for better readability
  - Production configuration:
    - Output structured JSON logs
    - Include all metadata fields
    - No pretty printing (for log aggregation tools)
  - File transport configuration:
    - Log errors to `logs/error.log` (level: error)
    - Log all to `logs/combined.log` (level: debug)
    - Configure log rotation (10MB max size, 7 days retention)
  - Create logger methods:
    - `logger.debug(message: string, context?: LogContext): void`
    - `logger.info(message: string, context?: LogContext): void`
    - `logger.warn(message: string, context?: LogContext): void`
    - `logger.error(message: string, context?: ErrorContext): void`
  - Create child logger factory:
    - `createChildLogger(context: LogContext): Logger` - Create child logger with persistent context
  - Helper function `enrichContextWithCorrelationId(context: LogContext): LogContext`:
    - Automatically inject correlation ID from AsyncLocalStorage if available
    - Merge with provided context
  - Export default logger instance and helper functions
  - Add comprehensive JSDoc comments with examples

### 5. Create Next.js Middleware for Request Logging

- Create `src/middleware.ts` (Next.js convention):
  - Import logger and correlation ID utilities
  - Define middleware function:
    - Generate correlation ID for each request
    - Store correlation ID in AsyncLocalStorage
    - Add correlation ID to response headers (`X-Correlation-Id`)
    - Log incoming request with:
      - Method, URL, headers (sanitized), query parameters
      - Correlation ID
      - User agent
    - Wrap request handling in try/catch
    - Log outgoing response with:
      - Status code, duration, correlation ID
    - Log errors if request fails
  - Export middleware configuration:
    - `matcher`: Apply to all API routes (`/api/:path*`)
  - Add JSDoc comments explaining middleware behavior

### 6. Add Logging to Agent Operations

- Open `src/mastra/agents/index.ts`:
  - Import logger at the top of the file
  - Create child logger for agent: `const agentLogger = createChildLogger({ agentName: 'sample_agent' })`
  - Add logging before agent creation:
    - Log agent initialization with configuration details (model, tools, memory settings)
  - Wrap agent operations in try/catch if not already:
    - Log when agent starts processing a request
    - Log when agent completes successfully
    - Log errors with full context (error message, stack trace, input state)
  - Add logging to memory operations:
    - Log when working memory is accessed
    - Log when state is updated
    - Log any memory errors
  - Add logging to tool execution:
    - Log which tool is being called
    - Log tool parameters (sanitized if needed)
    - Log tool results
    - Log tool errors with full context

### 7. Add Logging to Tool Execution

- Open `src/mastra/tools/index.ts`:
  - Import logger and types
  - For `setPlan` tool:
    - Log when plan is initialized with steps array
    - Log success or failure of plan creation
    - Include correlation ID and task context
  - For `updatePlanProgress` tool:
    - Log when step status is updated
    - Include step index, status, and note
    - Log errors if update fails
  - For `completePlan` tool:
    - Log when plan is completed
    - Include final status and any results
    - Log errors if completion fails
  - Wrap all tool execute functions in try/catch:
    - Log successful execution at debug level
    - Log errors at error level with full context
  - Add structured context to all logs:
    - Tool name, input parameters, output, duration

### 8. Add Logging to API Route Handlers

- Open `src/app/api/copilotkit/route.ts`:
  - Import logger and correlation utilities
  - Create route-level child logger: `const routeLogger = createChildLogger({ route: '/api/copilotkit' })`
  - Add logging at the start of POST handler:
    - Log incoming request with correlation ID
    - Log request method, headers (sanitized), body (sanitized)
  - Add logging after agent initialization:
    - Log available agents (enhance existing console.log)
    - Use `routeLogger.info` instead of `console.log`
  - Wrap runtime creation in try/catch:
    - Log successful runtime creation
    - Log errors with full context
  - Add logging before returning response:
    - Log outgoing response status
    - Log request duration
  - Add error boundary:
    - Catch any unhandled errors
    - Log with error level including correlation ID
    - Return appropriate error response

### 9. Add Logging to Workflow Operations

- Open `src/lib/dashboard/workflow.ts`:
  - Import logger at the top
  - Add logging to `validateGoogleAdvertiserId`:
    - Log validation attempts (debug level)
    - Log validation failures (warn level) with invalid ID
    - Log validation success (debug level)
  - Add logging to `createWorkflowParameters`:
    - Log when parameters are created
    - Include competitor name and sanitized parameters
  - Add logging to `validateWorkflowParameters`:
    - Log validation start with parameters
    - Log each validation failure with specific error
    - Log successful validation
    - Include correlation ID if available

### 10. Add Logging to Workflow UI Components

- Open `src/components/dashboard/WorkflowTriggerDialog.tsx`:
  - Import logger at the top
  - Create component-level child logger: `const workflowLogger = createChildLogger({ component: 'WorkflowTriggerDialog' })`
  - Add logging to `handleSubmit`:
    - Log workflow submission start with correlation ID
    - Log form validation results
    - Log successful submission with parameters
    - Enhance existing error logging (line 135):
      - Use `workflowLogger.error` instead of `console.error`
      - Include full error context (stack trace, form values)
      - Add correlation ID and timestamp
  - Add logging to form lifecycle:
    - Log when form is opened with competitor data
    - Log when form is cancelled
    - Log when form is reset
  - Add logging to form validation errors:
    - Log validation errors with field names and error messages
    - Help identify UX issues and validation problems

### 11. Add Logging to Database Operations (Future-Ready)

- Create `src/lib/db/logger.ts` (placeholder for future database logging):
  - Create `dbLogger` child logger
  - Export helper functions for logging database operations:
    - `logQuery(query: string, params: any[], duration: number): void`
    - `logQueryError(query: string, params: any[], error: Error): void`
    - `logTransaction(operation: string, tables: string[]): void`
  - Add JSDoc comments explaining how to integrate with database client
  - Add TODO comments for connecting to actual database operations

### 12. Add Error Boundary Logging (Client-Side)

- Create `src/components/ErrorBoundary.tsx`:
  - React error boundary component
  - Import logger (note: browser-compatible logging)
  - Catch React component errors
  - Log errors with component stack trace
  - Display user-friendly error UI
  - Include retry mechanism
- Update `src/app/layout.tsx` to wrap children with ErrorBoundary
- Configure client-side logger to send errors to server (optional future enhancement)

### 13. Configure Environment Variables

- Update `.env.example` with logging configuration:
  ```
  # Logging Configuration
  LOG_LEVEL=debug
  LOG_TO_FILE=true
  LOG_DIR=logs
  LOG_ROTATION_MAX_SIZE=10485760
  LOG_ROTATION_MAX_AGE=7d
  NODE_ENV=development
  ```
- Create `.env.local` with development settings
- Document environment variables in README or separate LOGGING.md

### 14. Set Up Log Directory and Rotation

- Create `logs/.gitkeep` file to ensure logs directory exists in repository
- Update `.gitignore` to exclude log files but keep directory:
  ```
  # Logs
  logs/*.log
  logs/*.json
  !logs/.gitkeep
  ```
- Configure log rotation in logger:
  - Max file size: 10MB
  - Max age: 7 days
  - Compress old logs (optional)
  - Create separate error and combined log files

### 15. Add Logging Documentation

- Create `docs/LOGGING.md` with:
  - Overview of logging infrastructure
  - Log levels and when to use each
  - How to add logging to new components/functions
  - Correlation ID usage and propagation
  - Log file locations and rotation policy
  - How to query logs in development
  - Production logging best practices
  - Example log entries for common scenarios
- Add logging section to main README.md:
  - Quick start for viewing logs
  - Environment variable configuration
  - Link to full logging documentation

### 16. Add Sensitive Data Sanitization

- Add sanitization utilities to `src/lib/logger.ts`:
  - `sanitizeHeaders(headers: Record<string, any>): Record<string, any>`:
    - Remove `authorization`, `cookie`, `api-key` headers
    - Redact sensitive header values
  - `sanitizeBody(body: any): any`:
    - Recursively redact fields like `password`, `token`, `secret`, `apiKey`
    - Replace with `[REDACTED]`
  - `sanitizeUrl(url: string): string`:
    - Remove query parameters with sensitive names
    - Replace with `[REDACTED]`
  - Apply sanitization in all logging calls that include request/response data

### 17. Add TypeScript Strict Type Checking

- Review all new logger files for proper type annotations:
  - `src/lib/logger.ts`: Ensure all functions have explicit return types
  - `src/lib/logger/types.ts`: Ensure all interfaces are properly exported
  - `src/lib/logger/correlation.ts`: Add strict types for correlation ID functions
  - `src/middleware.ts`: Add proper Next.js middleware types
- Run `npx tsc --noEmit` to check for type errors
- Fix any implicit `any` types
- Ensure logger methods accept strongly-typed context objects

### 18. Update Development Scripts

- Update `package.json` scripts:
  - Add `"logs:clean": "rm -rf logs/*.log"` - Clear all log files
  - Add `"logs:view": "tail -f logs/combined.log"` - View logs in real-time
  - Add `"logs:error": "tail -f logs/error.log"` - View error logs only
  - Ensure `dev:debug` script sets `LOG_LEVEL=debug`
- Test all scripts to verify they work correctly

### 19. Add Example Usage and Tests

- Create `src/lib/logger/__tests__/logger.test.ts` (example test file, not implemented yet):
  - Add placeholder test cases in comments:
    - Test logger initialization
    - Test log level filtering
    - Test context enrichment with correlation ID
    - Test error serialization
    - Test sanitization functions
  - Add TODO comments for implementing actual tests in future
- Create `examples/logging-examples.ts` with:
  - Example usage of logger in different scenarios
  - Example of creating child loggers
  - Example of correlation ID propagation
  - Example of error logging with context
  - Can be used as reference for developers

### 20. Validation and Testing

- Run all validation commands listed below
- Manually test logging in different scenarios:
  - Start development server and trigger various operations
  - Verify logs appear in console (pretty-printed)
  - Verify logs are written to files
  - Verify correlation IDs are propagated correctly
  - Trigger errors and verify they are logged with full context
  - Check log file rotation (may need to generate large logs)
  - Verify sensitive data is sanitized
  - Test in production build mode (JSON logging)

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `npx tsc --noEmit` - Verify TypeScript compilation with no errors
- `pnpm build` - Build the Next.js application to ensure logger works in production mode
- `pnpm lint` - Run ESLint to check code quality
- `pnpm dev` - Start development server and verify logging:
  - Check console for pretty-printed logs
  - Navigate to various pages and trigger operations
  - Check `logs/combined.log` for all logs
  - Check `logs/error.log` for error logs
  - Verify correlation IDs appear in logs
  - Trigger errors and verify they are logged with stack traces
  - Verify workflow logging captures all lifecycle events
  - Check that agent operations are logged
  - Verify API calls are logged with request/response data
  - Test log rotation by generating large log files (optional)
- Manual validation checklist:
  - Open browser console and verify no errors related to logger
  - Check that logs directory is created
  - Verify log files are created with proper names
  - Check log file content for proper JSON structure (in production build)
  - Verify sensitive data is redacted in logs
  - Test correlation ID propagation across async operations
  - Verify child loggers maintain context
  - Check that log levels are respected (debug logs only appear when LOG_LEVEL=debug)
  - Test middleware logging for API routes

## Notes

- **Why Pino**: Pino was chosen for its exceptional performance, structured JSON logging, and excellent TypeScript support. It's one of the fastest Node.js loggers and has minimal overhead, making it ideal for production use.

- **Correlation IDs**: Correlation IDs are crucial for tracking requests across asynchronous operations and distributed systems. They enable tracing a single user action through multiple services, functions, and database operations. The AsyncLocalStorage API ensures correlation IDs propagate automatically without manual passing.

- **Log Levels**: Use the following guidelines for log levels:
  - `debug`: Detailed information for debugging (disabled in production)
  - `info`: General informational messages about application flow
  - `warn`: Warning messages for potentially harmful situations
  - `error`: Error events that might still allow the application to continue

- **Structured Logging**: All logs should include structured context (JSON objects) rather than string interpolation. This enables:
  - Easy parsing and querying in log aggregation tools
  - Consistent log format across the application
  - Better searchability and filtering
  - Integration with monitoring tools (Datadog, New Relic, etc.)

- **Log Rotation**: Log rotation prevents disk space issues by limiting log file size and age. In production, consider using external log management (CloudWatch, Stackdriver, etc.) instead of file-based logging.

- **Security**: Never log sensitive data like passwords, API keys, tokens, or PII (Personally Identifiable Information). Always sanitize logs before writing. The sanitization utilities help prevent accidental exposure of sensitive data.

- **Performance**: Pino is designed for high performance, but excessive logging can still impact application performance. Use appropriate log levels and avoid logging in tight loops. In production, set `LOG_LEVEL=info` or `warn` to reduce overhead.

- **Browser Logging**: The logger is designed for server-side use (Node.js). For client-side logging, consider creating a separate browser-compatible logger or using browser console with structured context. Error boundaries can capture React errors and send them to the server for logging.

- **Future Enhancements**:
  - Integrate with log aggregation services (Datadog, Loggly, Splunk)
  - Add metrics and performance monitoring (response times, error rates)
  - Implement distributed tracing (OpenTelemetry integration)
  - Add log sampling for high-volume endpoints
  - Create dashboard for log visualization
  - Add alerting for critical errors
  - Implement audit logging for compliance
  - Add user activity tracking

- **Testing Strategy**: While automated tests are not part of this chore, consider writing:
  - Unit tests for sanitization functions
  - Unit tests for correlation ID generation and storage
  - Integration tests for logger configuration
  - End-to-end tests for correlation ID propagation

- **Migration Strategy**: Since this is new infrastructure, migration is straightforward:
  1. Install dependencies
  2. Create logger utilities
  3. Gradually replace `console.log` with logger calls
  4. Add error handling and logging to existing try/catch blocks
  5. Test thoroughly in development before deploying to production

- **Maintenance**: Regularly review logs to:
  - Identify patterns and recurring issues
  - Optimize log levels and reduce noise
  - Update sanitization rules as new sensitive fields are added
  - Monitor log file sizes and rotation policies
  - Check for log errors or warnings that might indicate application issues
