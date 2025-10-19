# Chore: Make Ad Analysis Asynchronous with Real-Time Updates

## Chore Description

Currently, when a user launches a new analysis via the "Ad Analysis Control Panel" dialog in `AdAnalysisPanel`, the request waits synchronously for the entire AI analysis to complete before returning. This causes:

1. **Long loading times**: The user sees a "Starting..." spinner while waiting for the full AI analysis to complete (which can take 30+ seconds)
2. **No background processing**: The analysis blocks the UI, forcing users to wait
3. **No automatic updates**: After analysis completes, results don't appear until the user manually refreshes the page
4. **Poor UX**: Users have no visibility into analysis progress or completion status

**Solution**: Implement asynchronous background processing with real-time polling:
- Analysis requests should return immediately with a task ID
- Analysis runs in the background (server-side async processing)
- Frontend polls for task status updates (every 3-5 seconds)
- When complete, UI automatically updates to show the new report
- Display progress indicators and status updates to the user

## Relevant Files

Use these files to resolve the chore:

### Backend API Routes
- **`src/app/api/analyze-ads/route.ts`** (MODIFY)
  - Currently executes synchronous analysis that blocks the response
  - Need to create a task record immediately and return task ID
  - Execute actual analysis asynchronously in the background
  - Update task progress and status as analysis proceeds

### Frontend Components
- **`src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`** (MODIFY)
  - Currently waits for full analysis response before closing dialog
  - Need to implement polling mechanism to check task status
  - Show live progress updates in the Active Tasks section
  - Auto-refresh reports list when analysis completes

- **`src/components/dashboard/competitor-detail/TaskStatusItem.tsx`** (CHECK/MODIFY IF NEEDED)
  - Currently displays static task status
  - May need updates to show real-time progress for running tasks

- **`src/app/dashboard/competitors/[id]/page.tsx`** (MODIFY)
  - Currently loads tasks once on mount
  - Need to implement periodic polling to refresh task list when analyses are running

### Database Repositories
- **`src/lib/db/repositories/analysis-tasks.ts`** (REVIEW)
  - Already has methods for creating, updating, and querying tasks
  - Confirm it supports all necessary status transitions (pending → running → completed/failed)

- **`src/lib/db/repositories/reports.ts`** (REVIEW)
  - Already has methods for creating and fetching reports
  - Ensure proper error handling for concurrent access

### Analysis Service
- **`src/lib/analysis/analysis-service.ts`** (MODIFY)
  - Currently executes analysis synchronously
  - Need to wrap execution in async background processing
  - Add progress tracking callbacks or events
  - Ensure proper error handling and task status updates

### Database Schema
- **`src/lib/db/schema.ts`** (REVIEW)
  - `analysisTasks` table already has status, progress, results fields
  - `reports` table already links to competitors and stores analysis results
  - Confirm schema supports all required fields (should be good as-is)

### New Files

#### `src/lib/analysis/background-processor.ts` (CREATE)
- Background task processor for running analyses asynchronously
- Queue management for analysis tasks
- Error handling and retry logic
- Progress tracking and status updates

#### `src/app/api/analysis-tasks/[id]/route.ts` (CREATE)
- GET endpoint to fetch individual task status by ID
- Used by frontend polling mechanism
- Returns task progress, status, and results/errors

## Step by Step Tasks

### Step 1: Create Analysis Task Status API Endpoint
- Create `src/app/api/analysis-tasks/[id]/route.ts`
- Implement GET handler that:
  - Accepts task ID as URL parameter
  - Fetches task from database using `analysisTasksRepository.getById()`
  - Returns task status, progress, results, and error message
  - Includes proper error handling for non-existent tasks
- Add Zod validation for request parameters
- Add comprehensive logging for debugging

### Step 2: Create Background Analysis Processor
- Create `src/lib/analysis/background-processor.ts`
- Implement `executeAnalysisInBackground()` function that:
  - Accepts analysis request parameters and task ID
  - Executes the appropriate analysis function (`executeBulkAnalysis`, `executeComponentAnalysis`, `executeLandingPageAnalysis`)
  - Updates task status to "running" before starting
  - Updates task progress during execution (if possible)
  - Creates report record on successful completion
  - Updates task status to "completed" with results
  - Updates task status to "failed" with error message on failure
  - Uses proper try-catch error handling
  - Logs all state transitions
- Use `setImmediate()` or `Promise.resolve().then()` to ensure non-blocking execution
- Consider using Node.js worker threads for truly parallel processing (optional enhancement)

### Step 3: Modify Analyze Ads API to Return Immediately
- Update `src/app/api/analyze-ads/route.ts` POST handler:
  - Create analysis task record immediately with status "pending"
  - Generate unique task ID using `nanoid()`
  - Call background processor asynchronously (don't await)
  - Return task ID and initial task status immediately to client
  - Remove synchronous analysis execution
  - Keep validation logic intact
  - Update response format to include task ID and status
- Add error handling for task creation failures
- Update logging to track async execution flow

### Step 4: Implement Frontend Polling in AdAnalysisPanel
- Update `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`:
  - Modify `handleSubmit()` to:
    - Close dialog immediately after receiving task ID response
    - Show toast notification: "Analysis started! Check Active Tasks for progress."
    - Trigger task polling mechanism
  - Add state for tracking active polling tasks: `const [pollingTaskIds, setPollingTaskIds] = useState<Set<string>>(new Set())`
  - Implement `pollTaskStatus()` function:
    - Fetches task status from `/api/analysis-tasks/[id]`
    - Checks if task is still running
    - Updates local tasks state with latest status
    - If completed, refreshes reports list
    - If failed, shows error toast
  - Implement `useEffect` hook for polling:
    - Polls every 3-5 seconds while tasks are running
    - Stops polling when all tracked tasks complete/fail
    - Cleans up intervals on component unmount
  - Update UI to show real-time progress indicators

### Step 5: Add Auto-Refresh for Reports List
- Update `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`:
  - When a task completes successfully, trigger reports list refresh
  - Add `refreshReports()` function that re-fetches from `/api/reports`
  - Call `refreshReports()` when polling detects task completion
  - Show toast notification: "Analysis complete! View report in Reports page."

### Step 6: Implement Page-Level Task Polling
- Update `src/app/dashboard/competitors/[id]/page.tsx`:
  - Add state for tracking running tasks
  - Implement polling mechanism similar to AdAnalysisPanel
  - Poll `/api/analysis-tasks?competitorId=${id}` every 5 seconds when tasks are running
  - Update tasks state automatically as statuses change
  - Stop polling when all tasks are completed/failed
  - Clean up polling interval on unmount

### Step 7: Enhance TaskStatusItem for Real-Time Display
- Review `src/components/dashboard/competitor-detail/TaskStatusItem.tsx`
- Verify it properly displays:
  - Running status with spinner/loading indicator
  - Progress percentage (if available)
  - Completed status with success indicator
  - Failed status with error message
- Add animated progress bar if progress tracking is implemented
- Add timestamp showing when task started/completed

### Step 8: Add Progress Tracking to Analysis Service (Optional Enhancement)
- Update `src/lib/analysis/analysis-service.ts`:
  - Add progress callback parameter to analysis functions
  - Call callback at key milestones:
    - 25%: Fetching ads
    - 50%: Building prompt
    - 75%: Executing AI analysis
    - 100%: Creating report
  - Update background processor to save progress to database
- This step is optional but provides better UX

### Step 9: Add Error Handling and Retry Logic
- Update background processor:
  - Wrap analysis execution in comprehensive try-catch
  - Log all errors with full context
  - Update task with descriptive error messages
  - Consider retry logic for transient failures (optional)
- Update frontend:
  - Display user-friendly error messages
  - Provide "Retry" button for failed tasks
  - Log errors to server using existing error logging infrastructure

### Step 10: Run Validation Commands
- Execute all validation commands listed below
- Verify zero regressions and all tests pass
- Test end-to-end flow manually:
  1. Start new analysis from dialog
  2. Verify dialog closes immediately
  3. Check that Active Tasks shows running status
  4. Wait for analysis to complete
  5. Verify task status updates to "completed"
  6. Verify report appears in Reports section
  7. Verify no page refresh required

## Validation Commands

Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - TypeScript compilation check for type safety
- `pnpm lint` - ESLint check for code quality
- `pnpm build` - Production build to verify no build errors
- **Manual E2E Test**: Start dev server, navigate to competitor detail page, trigger analysis, verify async behavior and auto-updates

## Notes

### Technical Considerations

1. **Database Transactions**: Ensure task creation and status updates are atomic to prevent race conditions

2. **Polling Performance**:
   - Use reasonable polling intervals (3-5 seconds) to balance responsiveness and server load
   - Stop polling when no running tasks exist
   - Use exponential backoff if implementing retry logic

3. **Memory Management**:
   - Clear polling intervals on component unmount to prevent memory leaks
   - Use `useRef` for tracking polling intervals to avoid stale closures

4. **Task Lifecycle**:
   ```
   pending → running → completed
                    ↘ failed
   ```

5. **Error Scenarios to Handle**:
   - Analysis service timeout
   - AI model API failures
   - Database connection issues
   - Invalid analysis parameters
   - No ads matching filters

6. **User Experience**:
   - Show clear loading states during polling
   - Display progress percentages if available
   - Provide actionable error messages
   - Allow users to continue working while analysis runs
   - Toast notifications for completion/failure

### Future Enhancements (Out of Scope)

- WebSocket-based real-time updates instead of polling
- Server-Sent Events (SSE) for push notifications
- Task cancellation capability
- Analysis queue with priority levels
- Rate limiting for concurrent analyses
- Historical task logs and audit trail
- Email notifications for long-running analyses
- Background job worker using BullMQ or similar queue system

### Testing Strategy

1. **Unit Tests**: Test background processor, task status updates, polling logic
2. **Integration Tests**: Test full API flow from request to completion
3. **E2E Tests**: Test user workflow from dialog to report viewing
4. **Load Tests**: Verify system handles multiple concurrent analyses
5. **Error Tests**: Verify proper handling of all error scenarios

### Rollback Plan

If issues arise:
1. Revert changes to `analyze-ads/route.ts` to restore synchronous behavior
2. Remove polling logic from frontend components
3. Delete background processor file
4. Task and report tables remain unchanged (backward compatible)
