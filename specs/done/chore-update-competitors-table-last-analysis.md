# Chore: Update CompetitorsTable Last Analysis Date Display

## Chore Description
Update the `CompetitorsTable` to display the actual last analysis datetime from the `last_analysis_date` column in the `competitors` table. Currently, the column exists in the database but may not be accurately populated. The requirement is to link this field to the most recent `image_analysis` or `text_analysis` record from the `ad_insights` table.

When an image or text analysis is created for any ad belonging to a competitor, we need to update the competitor's `last_analysis_date` field with the timestamp of that analysis. This will ensure the CompetitorsTable displays accurate "Last Analysis" information.

## Relevant Files
Use these files to resolve the chore:

### **Database Schema & Repositories**
- `src/lib/db/schema.ts` - Contains the `competitors` table schema with `lastAnalysisDate` field and `ad_insights` table with `image_analysis` and `text_analysis` JSONB columns
  - The `competitors.lastAnalysisDate` field is defined as `text("last_analysis_date")` (ISO date string, nullable)
  - The `ad_insights` table has `imageAnalysis`, `textAnalysis`, and `createdAt` timestamp columns

- `src/lib/db/repositories/competitors.ts` - Competitor repository with CRUD operations
  - Contains `update()` method that can be used to update the `lastAnalysisDate` field
  - All methods are user-scoped for multi-tenant security

- `src/lib/db/repositories/ad-insights.ts` - Ad insights repository
  - Contains `createImageAnalysisInsight()` and `createTextAnalysisInsight()` methods
  - These are the functions that create new analysis records and should trigger competitor update

### **Frontend Components**
- `src/components/dashboard/competitors/columns.tsx` - Column definitions for CompetitorsTable
  - Line 183-204: Contains the `lastAnalysisDate` column definition that displays formatted dates
  - Uses `formatAnalysisDate()` utility function to format the date display

- `src/components/dashboard/CompetitorsTable.tsx` - Main CompetitorsTable component
  - Fetches competitors data using `useCompetitors` hook
  - Passes data to the DataTable component which uses the columns

### **Utilities**
- `src/lib/dashboard/utils.ts` - Contains utility functions
  - Line 327-362: `formatAnalysisDate()` function formats the date for display
  - Returns "Never" if date is null/undefined
  - Returns relative time for recent dates (last 7 days)
  - Returns absolute date for older dates

### **API Routes**
- `src/app/api/competitors/route.ts` - Competitor CRUD API endpoints
  - GET endpoint fetches all competitors for authenticated user
  - POST endpoint creates new competitors

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Add Helper Function to Update Competitor Last Analysis Date
- Create a new helper function in `src/lib/db/repositories/competitors.ts` called `updateLastAnalysisDate()`
- This function should accept `competitorId: string` and `userId: string` parameters
- The function should update the competitor's `lastAnalysisDate` field to the current ISO timestamp
- Use the existing `update()` method internally with proper user scoping
- Add proper error handling and logging

### 2. Modify Image Analysis Insight Creation
- Update `createImageAnalysisInsight()` in `src/lib/db/repositories/ad-insights.ts`
- After successfully creating the image analysis insight, call the new `updateLastAnalysisDate()` helper
- Extract the `userId` from the context (will need to be passed as a parameter)
- Handle errors gracefully - if updating last analysis date fails, log the error but don't fail the entire operation
- Update the function signature to accept `userId: string` as an additional parameter

### 3. Modify Text Analysis Insight Creation
- Update `createTextAnalysisInsight()` in `src/lib/db/repositories/ad-insights.ts`
- After successfully creating the text analysis insight, call the new `updateLastAnalysisDate()` helper
- Extract the `userId` from the context (will need to be passed as a parameter)
- Handle errors gracefully - if updating last analysis date fails, log the error but don't fail the entire operation
- Update the function signature to accept `userId: string` as an additional parameter

### 4. Update All Callers of Analysis Insight Creation Functions
- Search for all locations where `createImageAnalysisInsight()` is called
- Update each call site to pass the `userId` parameter
- Search for all locations where `createTextAnalysisInsight()` is called
- Update each call site to pass the `userId` parameter
- Most likely locations: background processors, analysis API routes

### 5. Verify Competitor API Returns Last Analysis Date
- Review `src/app/api/competitors/route.ts` GET endpoint
- Ensure the `lastAnalysisDate` field is included in the response (it should be by default via the repository)
- Test that the field is properly serialized in the JSON response

### 6. Verify Frontend Display
- Confirm `src/components/dashboard/competitors/columns.tsx` already has the `lastAnalysisDate` column (Line 183-204)
- Confirm it uses the `formatAnalysisDate()` utility function which handles null/undefined gracefully
- No changes should be needed here unless the column is missing

### 7. Run Validation Commands
- Execute all validation commands listed below to ensure:
  - TypeScript compilation succeeds with no errors
  - Database queries work correctly
  - The CompetitorsTable displays the last analysis date correctly

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type-check the entire codebase to ensure no TypeScript errors
- `pnpm build` - Build the application to catch any build-time errors
- Manual test: Create a test image or text analysis for a competitor and verify the `last_analysis_date` is updated in the database
- Manual test: Open the CompetitorsTable in the browser and verify the "Last Analysis" column displays the correct datetime

## Notes
### Database Relationship Context
Based on the database inspection:
- The `competitors` table has a `last_analysis_date` column (text field storing ISO date string)
- The `ad_insights` table stores analysis results with these categories:
  - `"image-ad-analysis"` for image ad analysis (stored in `image_analysis` JSONB column)
  - `"text-ad-analysis"` for text ad analysis (stored in `text_analysis` JSONB column)
- Each `ad_insights` record has a `created_at` timestamp
- The `ad_insights.competitor_id` foreign key links to `competitors.id`

### Update Strategy
- We update `competitors.last_analysis_date` whenever a new image or text analysis is created
- We use the current timestamp (ISO format) when updating, not the `ad_insights.created_at` field
- This is simpler and ensures consistency
- The update happens synchronously after analysis creation succeeds

### User ID Context
- All competitor operations require `userId` for multi-tenant isolation
- The `updateLastAnalysisDate()` helper must enforce user scoping
- Analysis insight creation functions will need userId passed from their callers
- The userId is typically available in API route handlers via `getUserId()` or `requireAuth()`

### Error Handling
- If updating `last_analysis_date` fails, we should log the error but not fail the analysis creation
- This prevents analysis failures due to metadata update issues
- Consider adding a try-catch wrapper around the update call

### Migration Note
- No database migration is needed - the `last_analysis_date` column already exists
- Existing competitors may have `null` values - this is expected and handled by `formatAnalysisDate()`
- The column will be populated going forward as new analyses are created
