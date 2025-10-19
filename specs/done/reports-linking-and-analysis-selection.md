# Chore: Reports Linking and Analysis Selection Enhancement

## Chore Description

This chore addresses two main improvements to the Dominad reporting and analysis system:

1. **Reports-Competitors Linking**: Create a many-to-many relationship between reports and ads through a junction table `report_ads`, allowing reports to track which specific ads were analyzed. This replaces the current competitor-level association with a more granular ad-level association.

2. **Analysis Selection Logic Refactoring**: Fix the misconception in the current analysis workflow by ensuring:
   - **Bulk Analysis**: Only shows ads that have BOTH video analysis AND landing page analysis completed (full analysis)
   - **Component Analysis**: Only shows ads that have video analysis completed; provides a button to launch analysis for ads without it
   - **Landing Page Analysis**: Only shows landing pages that have analysis completed; provides a button to launch analysis for landing pages without it

## Relevant Files

Use these files to resolve the chore:

### Database Schema & Migrations
- **`src/lib/db/schema.ts:259-288`** - Current `reports` table definition. Need to add a new junction table `report_ads` to link reports with specific ads instead of just competitors.
- **`drizzle.config.ts`** - Drizzle configuration for generating migrations
- **`drizzle/meta/_journal.json`** - Migration journal tracking
- **`drizzle/`** - Directory containing SQL migration files

### Repositories
- **`src/lib/db/repositories/reports.ts`** - Reports repository. Need to add methods for:
  - Creating reports with associated ad IDs
  - Fetching ads associated with a report
  - Querying report metadata
- **`src/lib/db/repositories/ad-insights.ts:139-277`** - Contains methods for fetching video analysis and landing page analysis by ad ID. These are used to determine which ads have completed analyses.

### API Routes
- **`src/app/api/reports/route.ts`** - Reports API endpoint. May need updates to include ad associations in responses.
- **`src/app/api/reports/[id]/route.ts`** - Individual report endpoint. Should include associated ads in the response.

### Analysis Forms & Components
- **`src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx`** - Currently shows filter form. Need to:
  - Fetch ads with FULL analysis (both video + landing page)
  - Add ad selection UI (checkbox list)
  - Show "Analyze" button for ads without full analysis
  - Store selected ad IDs

- **`src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx:62-80`** - Currently fetches all ads. Need to:
  - Filter to only show ads with video analysis
  - Add "Analyze Ads" button for ads without video analysis
  - Link to analysis API to trigger video analysis

- **`src/components/dashboard/competitor-detail/LandingPageAnalysisForm.tsx:32-90`** - Currently fetches all ads with landing pages. Need to:
  - Filter to only show landing pages with analysis completed
  - Add "Analyze Landing Page" button for landing pages without analysis
  - Link to landing page analysis API

- **`src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx:83-147`** - Main analysis panel that handles form submission. Need to:
  - Update submission logic to pass selected ad IDs for all analysis types
  - Ensure report creation includes ad associations

### Types
- **`src/lib/dashboard/types.ts:59-69`** - `AnalysisRequest` interface. May need to ensure `adIds` is required for bulk-ads type.
- **`src/lib/dashboard/types.ts:72-89`** - `Report` interface. Should document that reports now link to specific ads.
- **`src/lib/dashboard/types.ts:385-441`** - `VideoAnalysisResult` interface - structure of video analysis stored in adInsights
- **`src/lib/dashboard/types.ts:443-489`** - `LandingPageAnalysisResult` interface - structure of landing page analysis stored in adInsights

### New Files

#### Database
- **`drizzle/0007_add_report_ads_junction.sql`** - Migration to create the `report_ads` junction table

#### Repository
- **`src/lib/db/repositories/report-ads.ts`** - New repository for managing report-ad associations

## Step by Step Tasks

### 1. Create Database Schema for Report-Ads Junction Table

- Add new `reportAds` table definition in `src/lib/db/schema.ts` after the `reports` table definition (around line 289):
  ```typescript
  export const reportAds = sqliteTable(
    "report_ads",
    {
      id: text("id").primaryKey(),
      reportId: text("report_id")
        .notNull()
        .references(() => reports.id, { onDelete: "cascade" }),
      adId: text("ad_id")
        .notNull()
        .references(() => ads.id, { onDelete: "cascade" }),
      createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    },
    (table) => ({
      reportIdIdx: index("report_ads_report_id_idx").on(table.reportId),
      adIdIdx: index("report_ads_ad_id_idx").on(table.adId),
      // Unique constraint to prevent duplicate entries
      uniqueReportAd: index("report_ads_unique_idx").on(table.reportId, table.adId),
    })
  );
  ```
- Add type exports for the new table:
  ```typescript
  export type ReportAd = typeof reportAds.$inferSelect;
  export type NewReportAd = typeof reportAds.$inferInsert;
  ```
- Update `Report` type JSDoc comment to mention that reports link to specific ads through the junction table

### 2. Generate and Apply Database Migration

- Run `pnpm db:generate` to create the migration file
- Review the generated migration SQL in `drizzle/000X_*.sql`
- Run `pnpm db:push` to apply the migration to the database
- Verify the `report_ads` table was created successfully

### 3. Create Report-Ads Repository

- Create new file `src/lib/db/repositories/report-ads.ts` with the following methods:
  - `linkAdsToReport(reportId: string, adIds: string[]): Promise<void>` - Creates junction records
  - `getAdsByReportId(reportId: string): Promise<string[]>` - Returns array of ad IDs for a report
  - `getReportsByAdId(adId: string): Promise<string[]>` - Returns array of report IDs for an ad
  - `unlinkAdFromReport(reportId: string, adId: string): Promise<void>` - Removes a single junction record
  - `unlinkAllAdsFromReport(reportId: string): Promise<void>` - Removes all ads from a report
- Include proper error handling and logging using the `logger` utility

### 4. Update Reports Repository

- Update `src/lib/db/repositories/reports.ts`:
  - Modify `create()` method to accept optional `adIds: string[]` parameter
  - After creating report, call `report-ads.linkAdsToReport()` if adIds provided
  - Add new method `getWithAds(reportId: string)` that joins with report_ads to return report with associated ad IDs
  - Update return type documentation to indicate reports can include associated ads

### 5. Update Reports API Routes

- Update `src/app/api/reports/route.ts`:
  - No changes needed for GET endpoint (listing)
  - Document that POST endpoint should accept `adIds` in request body

- Update `src/app/api/reports/[id]/route.ts`:
  - Modify GET handler to fetch report with associated ads using `reportsRepository.getWithAds()`
  - Include `adIds` array in the JSON response

### 6. Add Helper Functions for Analysis Status

- Create new file `src/lib/analysis/ad-analysis-status.ts` with helper functions:
  - `async getAdsWithFullAnalysis(competitorId: string, adIds?: string[]): Promise<Ad[]>` - Returns ads with both video AND landing page analysis
  - `async getAdsWithVideoAnalysis(competitorId: string, adIds?: string[]): Promise<Ad[]>` - Returns ads with video analysis only
  - `async getLandingPagesWithAnalysis(competitorId: string): Promise<Map<string, boolean>>` - Returns map of landing page URLs to analysis status
  - `async getAdsByIds(adIds: string[]): Promise<Ad[]>` - Helper to fetch multiple ads by IDs
- These functions query the `adInsights` table using methods from `src/lib/db/repositories/ad-insights.ts`

### 7. Update Bulk Analysis Form

- Update `src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx`:
  - Add props: `onAdSelectionChange: (adIds: string[]) => void`
  - Add state for loading ads: `const [ads, setAds] = useState<Ad[]>([])`
  - Add state for selected ads: `const [selectedAdIds, setSelectedAdIds] = useState<string[]>([])`
  - Add state for ads without analysis: `const [adsNeedingAnalysis, setAdsNeedingAnalysis] = useState<Ad[]>([])`
  - In `useEffect`, fetch ads with full analysis from `/api/ads?competitorId=${competitorId}&hasFullAnalysis=true`
  - Add checkbox list below filters to select specific ads (similar to ComponentAnalysisForm)
  - Add "Analyze Missing Ads" button (disabled if no ads need analysis) that redirects to video analysis workflow
  - Show count: "X ads available for bulk analysis"
  - Show warning if no ads have full analysis: "No ads with complete analysis found. Analyze ads first."
  - Call `onAdSelectionChange` when selection changes

### 8. Update Component Analysis Form

- Update `src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx`:
  - Modify `fetchAds()` to filter ads: only fetch ads with video analysis
  - Change API call to `/api/ads?competitorId=${competitorId}&hasVideoAnalysis=true`
  - Add state for ads needing analysis: `const [adsNeedingAnalysis, setAdsNeedingAnalysis] = useState<Ad[]>([])`
  - Fetch ads without video analysis separately
  - Add "Analyze Ads" button above the ad selection list that:
    - Shows count of ads needing analysis
    - Triggers bulk video analysis for ads without analysis
    - Disabled if no ads need analysis
  - Show loading state while analyzing
  - Refresh ad list after analysis completes

### 9. Update Landing Page Analysis Form

- Update `src/components/dashboard/competitor-detail/LandingPageAnalysisForm.tsx`:
  - Modify `fetchAdsWithLandingPages()` to check analysis status
  - For each landing page URL, check if analysis exists using `adInsights` repository
  - Add state: `const [landingPagesStatus, setLandingPagesStatus] = useState<Map<string, boolean>>(new Map())`
  - Disable radio button for landing pages without analysis
  - Add "Analyze This Landing Page" button next to each unanalyzed landing page
  - Button triggers landing page analysis via `/api/analyze-landing-page`
  - Show loading state while analyzing
  - Update status map after analysis completes
  - Show badge indicating analysis status ("Analyzed" vs "Not Analyzed")

### 10. Update Ad Analysis Panel

- Update `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`:
  - Ensure `filters` state includes selected ad IDs for bulk analysis
  - Update `handleSubmit()` to always include `adIds` in the request for all analysis types:
    - For `bulk-ads`: pass selected ad IDs from BulkAnalysisForm
    - For `component-specific`: pass selected ad IDs from ComponentAnalysisForm (already exists)
    - For `landing-page-full`: pass ad IDs associated with the selected landing page URL
  - Ensure validation checks that ads are selected for bulk analysis
  - Update error messages to be more specific about missing selections

### 11. Update Ads API Route

- Update `src/app/api/ads/route.ts` to support new query parameters:
  - `hasFullAnalysis=true` - Filter ads with both video and landing page analysis
  - `hasVideoAnalysis=true` - Filter ads with video analysis only
  - `hasLandingPageAnalysis=true` - Filter ads with landing page analysis only
- Implement filtering logic by joining with `adInsights` table and checking for existence of:
  - Video analysis: `category = "ai-marketing-analysis"` AND `metricName = "video-analysis-{adId}"`
  - Landing page analysis: `category = "landing-page-analysis"` AND `metricName = "landing-page-{adId}"`

### 12. Update Analysis API Routes

- Update `src/app/api/analyze-ads/route.ts`:
  - Ensure it accepts `adIds` array in request body for all analysis types
  - Create report with ad associations using `reportsRepository.create()` with `adIds` parameter
  - Store the report ID in the response

- Update `src/app/api/analyze-video-ad/route.ts`:
  - Add batch analysis support: accept array of ad IDs
  - Process multiple ads in parallel or sequentially
  - Return status for each ad

- Update `src/app/api/analyze-landing-page/route.ts`:
  - Ensure it creates proper `adInsights` records with category "landing-page-analysis"
  - Return analysis result in response

### 13. Update Type Definitions

- Update `src/lib/dashboard/types.ts`:
  - Update `Report` interface JSDoc to document `adIds` association
  - Ensure `AnalysisRequest` includes `adIds?: string[]` for all analysis types
  - Add JSDoc comment explaining that `adIds` should always be populated, even for bulk analysis

### 14. Test Database Operations

- Write test queries to verify:
  - Creating a report with ad associations
  - Fetching reports with associated ads
  - Querying ads with full analysis
  - Querying ads with partial analysis
  - Filtering ads by analysis status

### 15. Test UI Workflows

- Test Bulk Analysis workflow:
  - Verify only ads with full analysis are shown
  - Verify ad selection works correctly
  - Verify "Analyze Missing Ads" button appears when needed
  - Verify report creation includes selected ad IDs

- Test Component Analysis workflow:
  - Verify only ads with video analysis are shown
  - Verify "Analyze Ads" button triggers video analysis
  - Verify ad list refreshes after analysis

- Test Landing Page Analysis workflow:
  - Verify only analyzed landing pages are selectable
  - Verify "Analyze This Landing Page" button works
  - Verify status updates after analysis

### 16. Run Validation Commands

Execute every validation command to ensure the chore is complete with zero regressions.

## Validation Commands

Execute every command to validate the chore is complete with zero regressions.

- `pnpm db:generate` - Verify migration generation works without errors
- `pnpm db:push` - Verify migration applies successfully to database
- `pnpm tsc --noEmit` - Verify TypeScript compilation succeeds with no type errors
- `pnpm lint` - Verify ESLint passes with no warnings or errors
- `pnpm build` - Verify Next.js build succeeds (tests client and server code compilation)

## Notes

### Database Design Decisions

- **Junction Table Pattern**: Using `report_ads` as a many-to-many junction table allows:
  - Multiple reports to reference the same ads
  - Reports to track exactly which ads were analyzed
  - Efficient queries for "all ads in a report" and "all reports for an ad"
  - Clean cascade deletion when reports or ads are deleted

- **Migration Timing**: The migration creates the new table but existing reports will have no ad associations. This is acceptable since:
  - Existing reports were competitor-level analyses
  - New reports will properly track ad associations
  - No data migration is needed

### Analysis Status Logic

- **Full Analysis** = Video Analysis + Landing Page Analysis
  - Required for bulk analysis because we need complete data about the ad creative AND its landing page
  - Stored in separate `adInsights` records with different categories

- **Video Analysis Only**
  - Required for component analysis (analyzing specific creative elements)
  - Stored with `category = "ai-marketing-analysis"`

- **Landing Page Analysis Only**
  - Required for landing page analysis
  - Stored with `category = "landing-page-analysis"`

### UI/UX Improvements

- **Progressive Disclosure**: Forms now show exactly what's available to analyze, preventing user confusion
- **Action Buttons**: "Analyze" buttons allow users to prepare ads for analysis in-context
- **Status Indicators**: Clear badges and counts show analysis readiness
- **Validation**: Proper form validation prevents submitting incomplete analysis requests

### Performance Considerations

- **Filtering at Database Level**: Use SQL joins to filter ads by analysis status rather than fetching all ads and filtering in JavaScript
- **Batching**: Support batch video analysis to avoid multiple sequential API calls
- **Caching**: Consider caching analysis status checks if performance becomes an issue

### Future Enhancements

- Add ability to re-run analysis on ads that already have analysis
- Add bulk operations: "Analyze All Ads" button
- Add progress tracking for batch analysis operations
- Add ability to view analysis results inline in the selection forms
