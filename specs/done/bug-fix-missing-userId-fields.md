# Bug: Fix TypeScript errors caused by missing userId fields after user authentication migration

## Bug Description
The codebase has TypeScript compilation errors in database operations because the schema was updated to require `userId` for multi-user support (Supabase authentication), but several API routes and background processing functions haven't been updated to include this field when creating or updating database records.

**Symptoms:**
- TypeScript compilation fails with "Property 'userId' is missing" errors
- 8 TypeScript errors in total across 2 files:
  - `src/app/api/analyze-ads/route.ts` (1 error)
  - `src/lib/analysis/background-processor.ts` (7 errors)

**Expected behavior:**
- All TypeScript errors should resolve
- Database operations should include userId for multi-tenant data isolation
- API routes should use authenticated user's ID from Supabase session
- Background tasks should preserve userId context throughout processing

**Actual behavior:**
- TypeScript compilation fails
- Cannot create analysis tasks without userId
- Cannot update analysis tasks without userId
- Cannot create reports without userId

## Problem Statement
After migrating to Supabase authentication and adding userId fields to database tables (competitors, analysis_tasks, reports, ads, ad_insights), the following database operations still attempt to create/update records without providing the required userId parameter:

1. **Analysis API** (`src/app/api/analyze-ads/route.ts:50`) - creating analysis tasks without userId
2. **Background processor** (`src/lib/analysis/background-processor.ts`) - updating tasks and creating reports without userId in 7 locations:
   - Line 71: `analysisTasksRepository.update(taskId, {...})` missing userId parameter
   - Line 83: `analysisTasksRepository.updateProgress(taskId, 25)` missing userId parameter
   - Line 105: `analysisTasksRepository.fail(taskId, errorMessage)` missing userId parameter
   - Line 110: `analysisTasksRepository.updateProgress(taskId, 50)` missing userId parameter
   - Line 200: `analysisTasksRepository.updateProgress(taskId, 75)` missing userId parameter
   - Line 204: `reportsRepository.create({...})` missing userId in data object
   - Line 254: `analysisTasksRepository.fail(taskId, errorMessage)` missing userId parameter

## Solution Statement
The fix requires a surgical approach to thread userId through the analysis workflow:

1. **Extract userId from authenticated session** in the API route using Supabase auth helpers
2. **Pass userId to background processor** through the analysis request parameters
3. **Update background processor** to accept and use userId for all repository calls
4. **Update repository method signatures** that were changed to require userId (update, updateProgress, complete, fail)

This maintains multi-tenant data isolation while preserving the existing background processing architecture.

## Steps to Reproduce
1. Run `pnpm tsc --noEmit` in the project root
2. Observe 8 TypeScript compilation errors in analyze-ads route and background processor
3. Errors indicate missing userId fields in database operations

## Root Cause Analysis
The root cause is a schema migration that added userId fields for multi-tenant support, but the corresponding application code wasn't updated in the analysis workflow:

1. **Schema changes** (completed):
   - `competitors` table now has `userId` field (line 12 in schema.ts)
   - `analysis_tasks` table now has `userId` field (line 186 in schema.ts)
   - `reports` table now has `userId` field (line 268 in schema.ts)

2. **Repository changes** (completed):
   - `analysis-tasks.ts` repository methods now require userId:
     - `update(id, userId, data)` - changed signature (line 70-98)
     - `updateProgress(id, userId, progress)` - changed signature (line 128-141)
     - `complete(id, userId, results?)` - changed signature (line 146-164)
     - `fail(id, userId, errorMessage)` - changed signature (line 169-186)
   - `reports.ts` repository requires userId in create data object (line 158-187)

3. **Application code** (NOT updated - causing errors):
   - Analysis API route doesn't extract userId from session before creating tasks
   - Background processor doesn't accept userId in its function parameters
   - Background processor doesn't pass userId to repository method calls

## Relevant Files
Use these files to fix the bug:

- **`src/app/api/analyze-ads/route.ts`** - API route that creates analysis tasks
  - Line 50: Creating analysis task without userId
  - Needs to extract userId from Supabase session before creating task
  - Needs to pass userId to background processor

- **`src/lib/analysis/background-processor.ts`** - Background analysis processor
  - Lines 24-40: Interface `AnalysisRequestParams` needs userId field
  - Lines 46-256: Function `executeAnalysisInBackground` needs to accept and use userId
  - Lines 71, 83, 110, 200: Calls to `update` and `updateProgress` missing userId parameter
  - Lines 105, 254: Calls to `fail` missing userId parameter
  - Line 204: Call to `create` report missing userId in data object
  - Line 262-282: Function `startBackgroundAnalysis` needs to accept userId in params

- **`src/lib/auth/session.ts`** - Authentication helper functions (READ ONLY)
  - Line 41-44: `getUserId()` function to extract userId from session
  - Used as reference for how to get authenticated user ID

- **`src/lib/db/repositories/analysis-tasks.ts`** - Analysis tasks repository (READ ONLY)
  - Lines 70-98: `update(id, userId, data)` - updated signature requires userId
  - Lines 128-141: `updateProgress(id, userId, progress)` - updated signature requires userId
  - Lines 146-164: `complete(id, userId, results?)` - updated signature requires userId
  - Lines 169-186: `fail(id, userId, errorMessage)` - updated signature requires userId
  - Used as reference for correct method signatures

- **`src/lib/db/repositories/reports.ts`** - Reports repository (READ ONLY)
  - Lines 158-187: `create(data, adIds?)` - requires userId in data object
  - Used as reference for correct create signature

## Step by Step Tasks

### 1. Update Analysis API route to extract and pass userId
- Import `getUserId` from `@/lib/auth/session` in `src/app/api/analyze-ads/route.ts`
- After line 38, extract userId from session using `await getUserId()`
- Return 401 Unauthorized error if userId is null (user not authenticated)
- Add `userId` field to the task creation call at line 50-65
- Pass `userId` to `startBackgroundAnalysis` call at line 74-83

### 2. Update AnalysisRequestParams interface to include userId
- In `src/lib/analysis/background-processor.ts`, add `userId: string` field to `AnalysisRequestParams` interface (line 24-40)

### 3. Update executeAnalysisInBackground function to use userId
- Extract `userId` from params destructuring at line 49-58
- Update `analysisTasksRepository.update` call at line 71 to include userId as second parameter
- Update `analysisTasksRepository.updateProgress` call at line 83 to include userId as second parameter
- Update `analysisTasksRepository.fail` call at line 105 to include userId as second parameter
- Update `analysisTasksRepository.updateProgress` call at line 110 to include userId as second parameter
- Update `analysisTasksRepository.updateProgress` call at line 200 to include userId as second parameter
- Add `userId` field to `reportsRepository.create` data object at line 204-225
- Update `analysisTasksRepository.complete` call at line 232 to include userId as second parameter
- Update `analysisTasksRepository.fail` call at line 254 to include userId as second parameter

### 4. Run validation commands to verify the fix
- Run `pnpm tsc --noEmit` to verify all TypeScript errors are resolved
- Verify output shows 0 errors

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm tsc --noEmit` - TypeScript compilation check must show 0 errors
- `pnpm build` - Production build must complete without errors

## Notes
- This is a surgical fix focused only on threading userId through the analysis workflow
- The deleted scripts (`scripts/db-migrate-to-supabase.ts` and `scripts/db-seed.ts`) are already removed from the codebase (shown in git status as deleted), so they don't need to be fixed
- No new libraries or dependencies are required
- The authentication middleware is already set up and working (`middleware.ts` with Supabase session management)
- The fix maintains the existing asynchronous background processing architecture
- All repository methods are already properly secured with user-scoped queries (using `and(eq(...), eq(userId, ...))` in WHERE clauses)
- After this fix, all database operations will properly isolate data per user for multi-tenant support
