# Chore: Add Console Logging and Fix Competitor Data Synchronization

## Chore Description

This chore involves two interconnected tasks:

1. **Console Logging Enhancement**: Add comprehensive console logging throughout the application to improve debugging and understanding of application flow. This includes logging competitor CRUD operations, state changes, data fetching/transformations, and user interactions using the existing logger infrastructure (`src/lib/logger.ts`) with appropriate log levels and correlation IDs.

2. **Competitor Data Synchronization**: Fix data synchronization between the competitors list (`/dashboard/competitors`) and competitor detail page (`/dashboard/competitors/[id]`). Currently, both pages use mock data from `src/lib/dashboard/data.ts`, but they operate independently without sharing state. When a competitor is updated in the table, the detail page doesn't reflect changes until manual refresh. The solution requires implementing React state management (Context API) to share competitor data across both pages and enable real-time synchronization.

## Relevant Files

Use these files to resolve the chore:

### Existing Files to Modify

- **`src/lib/dashboard/data.ts`** - Contains mock competitors data that both pages currently reference independently. Needs to be accessed through a centralized state management solution.

- **`src/components/dashboard/CompetitorsTable.tsx`** - Main table component that manages local state for competitors using `useState`. Handles CRUD operations (create, edit, delete, toggle monitoring) but state changes are isolated. Needs to be connected to global state context and add logging for all operations.

- **`src/components/dashboard/CompetitorFormDialog.tsx`** - Form dialog for creating/editing competitors. Handles form submission with validation. Needs logging for form interactions (open, submit, validation errors, close).

- **`src/components/dashboard/WorkflowTriggerDialog.tsx`** - Dialog for triggering competitor analysis workflows. Needs logging for workflow trigger events.

- **`src/app/dashboard/competitors/page.tsx`** - Page component that passes mock data to CompetitorsTable. Needs to consume global state context instead of directly importing mock data.

- **`src/app/dashboard/competitors/[id]/page.tsx`** - Competitor detail page that fetches competitor data using helper functions. Currently re-fetches from mock data on each render. Needs to consume global state context and log data fetching operations.

- **`src/components/dashboard/competitor-detail/CompetitorHeader.tsx`** - Displays competitor header information on detail page. Needs logging when edit action is triggered.

- **`src/lib/logger.ts`** - Existing logger infrastructure with pino-based structured logging. Already supports correlation IDs, log levels (debug, info, warn, error), and child loggers. Will be used throughout the application.

- **`src/lib/logger/types.ts`** - Type definitions for logging contexts (LogContext, ErrorContext, WorkflowContext, etc.). May need extension for competitor-specific context.

- **`src/lib/logger/correlation.ts`** - Correlation ID generation and async storage for request tracking. Will be used to track user sessions and operations.

### New Files to Create

- **`src/contexts/CompetitorContext.tsx`** - React Context provider for managing global competitor state. Will handle CRUD operations, state updates, and synchronization across all components. Will include comprehensive logging for all state mutations.

- **`src/hooks/useCompetitors.tsx`** - Custom hook for consuming CompetitorContext. Provides clean API for components to access and modify competitor data.

- **`src/app/dashboard/layout.tsx` (if doesn't exist) or modify existing** - Dashboard layout component to wrap all dashboard pages with CompetitorContext provider, ensuring state is available throughout the dashboard.

## Step by Step Tasks

### Step 1: Create Competitor Context Provider

Create the global state management infrastructure for competitor data:

- Create `src/contexts/CompetitorContext.tsx` with:
  - Context definition with competitor state, loading state, and CRUD operation methods
  - Provider component that initializes state with mock data from `src/lib/dashboard/data.ts`
  - `createCompetitor`, `updateCompetitor`, `deleteCompetitor`, `toggleMonitoring` methods
  - Comprehensive logging for all state mutations using `logger.info()`, `logger.debug()`, `logger.error()`
  - Correlation ID generation for tracking user sessions
  - Error handling with structured error logging

- Create `src/hooks/useCompetitors.tsx` with:
  - Custom hook that consumes CompetitorContext
  - Type-safe access to context values
  - Error handling if used outside provider
  - Helper methods for common operations (`getCompetitorById`, `getActiveCompetitors`, etc.)
  - Logging for hook initialization and data access

### Step 2: Integrate Context Provider into Dashboard Layout

Wrap the dashboard pages with the CompetitorContext provider:

- Modify `src/app/dashboard/layout.tsx` (create if it doesn't exist):
  - Import and wrap children with `CompetitorProvider`
  - Add logging for dashboard layout mounting/unmounting
  - Ensure provider wraps all dashboard routes (`/dashboard/competitors`, `/dashboard/competitors/[id]`, etc.)

### Step 3: Refactor Competitors List Page

Update the competitors list page to use global state:

- Modify `src/app/dashboard/competitors/page.tsx`:
  - Remove direct import of `mockCompetitors`
  - Use `useCompetitors()` hook to access global state
  - Add logging for page mount, data fetch, and user navigation
  - Log correlation ID for the page session

- Modify `src/components/dashboard/CompetitorsTable.tsx`:
  - Remove local `useState` for competitors
  - Use `useCompetitors()` hook for all CRUD operations
  - Add comprehensive logging:
    - `logger.info()` for user actions (create competitor button clicked, edit initiated, delete initiated)
    - `logger.debug()` for state changes (competitor added, updated, deleted, monitoring toggled)
    - `logger.error()` for any errors during operations
  - Include correlation IDs in all log contexts
  - Log table renders and data transformations

### Step 4: Refactor Competitor Detail Page

Update the competitor detail page to use global state and reflect changes immediately:

- Modify `src/app/dashboard/competitors/[id]/page.tsx`:
  - Remove direct calls to `getCompetitorById()` from mock data
  - Use `useCompetitors()` hook to get competitor by ID from global state
  - Add logging:
    - `logger.info()` for page mount with competitor ID
    - `logger.debug()` for data fetching and transformations
    - `logger.warn()` for competitor not found scenarios
    - `logger.error()` for any errors
  - Log when competitor data changes are detected
  - Include correlation IDs for tracking user flow from list to detail page

- Modify `src/components/dashboard/competitor-detail/CompetitorHeader.tsx`:
  - Add logging when edit button is clicked
  - Log competitor details being displayed
  - Use correlation ID from parent component

### Step 5: Add Logging to Form Dialogs

Add comprehensive logging to all form interactions:

- Modify `src/components/dashboard/CompetitorFormDialog.tsx`:
  - Add logging:
    - `logger.info()` when dialog opens (mode: create/edit, competitor ID if editing)
    - `logger.debug()` for form field changes and validation
    - `logger.info()` for form submission with sanitized data
    - `logger.warn()` for validation errors
    - `logger.error()` for submission errors
    - `logger.debug()` when dialog closes (with/without submission)
  - Include correlation IDs in all log contexts
  - Log form mode (create vs edit) and competitor data (sanitized)

- Modify `src/components/dashboard/WorkflowTriggerDialog.tsx`:
  - Add logging:
    - `logger.info()` when workflow dialog opens with competitor details
    - `logger.debug()` for parameter collection
    - `logger.info()` for workflow trigger submission with parameters
    - `logger.error()` for workflow trigger failures
  - Include workflow correlation ID for tracking end-to-end workflow execution
  - Log workflow parameters (sanitized)

### Step 6: Add Logging to Other Competitor Detail Components

Add logging to remaining competitor detail page components:

- Modify `src/components/dashboard/competitor-detail/AdCard.tsx`:
  - Add `logger.debug()` for ad card rendering
  - Log ad details and transformations

- Modify `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`:
  - Add logging for analysis panel rendering
  - Log task status changes and analysis results

- Modify `src/components/dashboard/competitor-detail/AdTimeline.tsx`:
  - Add logging for timeline data fetching and rendering
  - Log timeline filtering and transformations

- Modify `src/components/dashboard/competitor-detail/InsightsDashboard.tsx`:
  - Add logging for insights data processing
  - Log insight calculations and trend analysis

### Step 7: Enhance Logger Types for Competitor Operations

Extend logger type definitions for competitor-specific contexts:

- Modify `src/lib/logger/types.ts`:
  - Add `CompetitorContext` interface extending `LogContext`:
    - `competitorId?: string`
    - `competitorName?: string`
    - `operation?: 'create' | 'read' | 'update' | 'delete' | 'toggle_monitoring'`
    - `changedFields?: string[]`
    - `previousValues?: Record<string, unknown>`
    - `newValues?: Record<string, unknown>`
  - Add `FormContext` interface for form interactions:
    - `formName?: string`
    - `formMode?: 'create' | 'edit'`
    - `formAction?: 'open' | 'submit' | 'close' | 'validate'`
    - `validationErrors?: string[]`

### Step 8: Add Logger Utility Functions

Create helper functions for common competitor logging patterns:

- Modify `src/lib/dashboard/utils.ts`:
  - Add `logCompetitorOperation()` function:
    - Accepts operation type, competitor data, and optional context
    - Creates structured log entry with correlation ID
    - Sanitizes sensitive data
    - Calls appropriate logger method based on operation type
  - Add `logFormInteraction()` function:
    - Logs form-related events with consistent structure
    - Includes form state and validation status
  - Export logger convenience methods for dashboard operations

## Validation Commands

Execute every command to validate the chore is complete with zero regressions.

### Build and Type Check
- `pnpm run build` - Build the application to ensure no TypeScript errors and all imports resolve correctly

### Lint
- `pnpm run lint` - Run ESLint to ensure code quality and no linting errors

### Development Server
- `pnpm run dev` - Start the development server and manually test:
  1. Navigate to `/dashboard/competitors`
  2. Create a new competitor and verify console logs appear
  3. Edit an existing competitor and verify console logs appear
  4. Toggle monitoring status and verify console logs appear
  5. Click on a competitor to view detail page
  6. Verify competitor data displays correctly on detail page
  7. Edit competitor from detail page
  8. Return to competitors list and verify changes are reflected immediately
  9. Open browser console and verify all logs include correlation IDs
  10. Verify log levels are appropriate (info for user actions, debug for state changes, error for failures)
  11. Trigger workflow from detail page and verify workflow logs appear
  12. Delete a competitor and verify it's removed from both list and detail page (if navigating back)

## Notes

### Logger Infrastructure
- The existing logger in `src/lib/logger.ts` uses pino for structured logging
- Logs are output as JSON in production for parsing by log aggregators
- Correlation IDs are automatically enriched using `enrichContextWithCorrelationId()`
- Use `logger.child()` to create child loggers with persistent context (e.g., `competitorId`)
- Log levels:
  - `debug`: Internal state changes, data transformations, component renders
  - `info`: User actions, operation completions, workflow triggers
  - `warn`: Validation errors, non-critical issues, deprecated features
  - `error`: Exceptions, failed operations, critical errors

### Data Synchronization Strategy
- Using React Context API instead of external state management libraries (Redux, Zustand) to minimize dependencies
- Context provider initializes with mock data from `src/lib/dashboard/data.ts`
- In future, the context can be modified to fetch from API instead of mock data
- All components will re-render when competitor data changes through context
- This approach maintains React's declarative paradigm and simplifies testing

### Correlation ID Usage
- Generate correlation ID when user lands on dashboard (`generateCorrelationId()`)
- Store in session storage for persistence across page navigation
- Pass correlation ID through all logging calls in the user's session
- Include in all API calls (future) for end-to-end request tracing
- Format: `req_<timestamp>_<random>` (e.g., `req_1704067200000_abc123def456`)

### Testing Considerations
- Manual testing required due to no existing test suite
- Focus on testing data flow: create competitor in list → view in detail page → edit in detail → verify list updates
- Test all CRUD operations: Create, Read (both pages), Update (both pages), Delete
- Verify browser console shows structured logs with all required fields
- Test edge cases: editing non-existent competitor, deleting then navigating to detail page

### Future Enhancements
- Replace mock data with API calls in CompetitorContext
- Add optimistic updates for better UX
- Implement error boundaries with logging
- Add performance logging for slow operations
- Implement log filtering in development for easier debugging
- Add toast notifications with correlation IDs for user reference
- Persist logs to backend for analytics and debugging
