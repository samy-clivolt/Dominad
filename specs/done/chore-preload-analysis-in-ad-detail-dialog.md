# Chore: Preload Individual Ad Analysis in AdDetailDialog

## Chore Description
Currently, when a user opens the AdDetailDialog to view ad details, the ad analysis results (image analysis, text analysis, landing page analysis) are not automatically loaded even if they already exist in the database. Users must click the "Analyze Ad" button again to fetch and display the existing analysis, creating unnecessary friction and duplicate API calls.

This chore ensures that:
1. When AdDetailDialog opens, it automatically fetches any existing analysis from the database
2. Analysis results are immediately displayed if available
3. The "Analyze Ad" button only triggers new analysis if none exists
4. When a batch report is generated via AdAnalysisPanel, all individual ad analyses are stored in the database
5. Opening any ad from that batch will show the pre-computed analysis without requiring manual action

## Relevant Files
Use these files to resolve the chore:

### Components
- `src/components/dashboard/ads/AdDetailDialog.tsx` - **UPDATE** - Add automatic fetching of existing analysis on dialog open (lines 77-96). Currently resets all analysis states to null; needs to check database first.
- `src/components/dashboard/competitor-detail/AdTimeline.tsx` - Uses AdDetailDialog (line 18, 391). No changes needed but validates dialog usage.
- `src/components/dashboard/competitor-detail/AdsManagementPanel.tsx` - Uses AdDetailDialog (line 202). No changes needed but validates dialog usage.

### API Routes
- `src/app/api/analyze-image-ad/route.ts` - **REFERENCE** - GET endpoint (lines 134-183) already supports fetching existing analysis by adId + competitorId
- `src/app/api/analyze-text-ad/route.ts` - **REFERENCE** - GET endpoint (lines 146-195) already supports fetching existing analysis by adId + competitorId
- `src/app/api/analyze-landing-page/route.ts` - **REFERENCE** - GET endpoint for landing page analysis (similar pattern)
- `src/app/api/ads/[id]/route.ts` - **NEW ENDPOINT** - Add new GET endpoint to fetch ad with all associated analyses in a single call

### Database Repositories
- `src/lib/db/repositories/ad-insights.ts` - **REFERENCE** - Contains methods to fetch analysis:
  - `getImageAnalysisByAdId(adId, competitorId)` (lines 283-310)
  - `getTextAnalysisByAdId(adId, competitorId)` (lines 355-382)
  - `getLandingPageAnalysisByAdId(adId, competitorId)` (lines 211-238)
- `src/lib/db/repositories/ads.ts` - **REFERENCE** - Ad repository using facade pattern over normalized schema

### Background Processing
- `src/lib/analysis/background-processor.ts` - **UPDATE** - Ensure individual analyses are stored when batch reports complete (currently only stores aggregated results, needs to store per-ad insights)

### Types
- `src/lib/dashboard/types.ts` - **REFERENCE** - Contains Ad, ImageAdAnalysisResult, TextAdAnalysisResult, LandingPageAnalysisResult types

### New Files
- `src/app/api/ads/[id]/analysis/route.ts` - **NEW FILE** - Unified endpoint to fetch all analyses for a single ad

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create Unified Analysis Fetching API Endpoint
- Create new file `src/app/api/ads/[id]/analysis/route.ts`
- Implement GET handler accepting `adId` from params and `competitorId` from query string
- Use Zod to validate query parameters: `z.object({ competitorId: z.string().min(1) })`
- Call all three repository methods in parallel using `Promise.all()`:
  - `getImageAnalysisByAdId(adId, competitorId)`
  - `getTextAnalysisByAdId(adId, competitorId)`
  - `getLandingPageAnalysisByAdId(adId, competitorId)`
- Return JSON response with structure:
  ```typescript
  {
    success: true,
    analyses: {
      image: imageInsight?.imageAnalysis || null,
      text: textInsight?.textAnalysis || null,
      landingPage: landingPageInsight?.landingPageAnalysis || null
    },
    cached: true // indicates data from database
  }
  ```
- Add comprehensive error handling and logging
- Handle case where competitorId is missing (return 400 error)
- Handle case where no analyses exist (return success with all null values)

### 2. Update AdDetailDialog to Auto-Fetch Existing Analysis
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- In the `useEffect` hook (lines 77-96), replace the reset logic with fetch logic:
  - Keep media-related state resets
  - Remove the `setImageAnalysis(null)`, `setTextAnalysis(null)`, `setLandingPageAnalysis(null)` calls
  - Add async function `fetchExistingAnalyses()` inside the useEffect
  - Call new API endpoint: `GET /api/ads/${ad.id}/analysis?competitorId=${ad.competitorId}`
  - If response is successful, set analysis states from response data:
    ```typescript
    if (data.analyses.image) setImageAnalysis(data.analyses.image);
    if (data.analyses.text) setTextAnalysis(data.analyses.text);
    if (data.analyses.landingPage) setLandingPageAnalysis(data.analyses.landingPage);
    ```
  - Set loading states to false after fetch completes
  - Log any errors but don't block dialog from opening
- Wrap fetch call in try-catch to handle network errors gracefully
- Only fetch if `ad.id` and `ad.competitorId` are present

### 3. Update Analysis Trigger Functions to Check Existing Data
- In `analyzeImage` function (lines 164-279):
  - Check if `imageAnalysis` state is already populated
  - If yes, skip analysis and show toast: "Analysis already loaded"
  - If no, proceed with existing logic (check database, then trigger new analysis)
- In `analyzeText` function (lines 281-334):
  - Check if `textAnalysis` state is already populated
  - If yes, skip analysis and show toast: "Analysis already loaded"
  - If no, proceed with existing logic
- In `analyzeLandingPage` function (lines 113-162):
  - Check if `landingPageAnalysis` state is already populated
  - If yes, skip analysis and show toast: "Analysis already loaded"
  - If no, proceed with existing logic
- Update button disabled state to check if analysis exists (disable if already loaded)

### 4. Update Background Processor to Store Individual Analyses
- Open `src/lib/analysis/background-processor.ts`
- In `executeBulkAnalysis` flow (around line 131):
  - After getting aggregated results, iterate through each ad in the `ads` array
  - For each ad, determine ad type and call appropriate analysis tool
  - Store individual results using repository methods:
    - For image ads: `adInsightsRepository.createImageAnalysisInsight(adId, competitorId, analysis)`
    - For text ads: `adInsightsRepository.createTextAnalysisInsight(adId, competitorId, analysis)`
- In `executeComponentAnalysis` flow (around line 146):
  - Similar pattern: store individual ad analyses after component analysis completes
- In `executeLandingPageAnalysis` flow:
  - Store landing page analysis for each ad associated with the landing page URL
  - Use `adInsightsRepository.createLandingPageAnalysisInsight(adId, competitorId, analysis)`
- Add progress updates for storing individual insights (e.g., 80-90% progress range)
- Wrap individual insight creation in try-catch to prevent one failure from blocking the entire batch
- Log successes and failures for each individual insight creation

### 5. Add Loading States for Auto-Fetch
- In AdDetailDialog, add new state variable:
  ```typescript
  const [autoFetchLoading, setAutoFetchLoading] = useState(false);
  ```
- Set `autoFetchLoading = true` when starting auto-fetch in useEffect
- Set `autoFetchLoading = false` when auto-fetch completes (success or error)
- Update AdAnalysisCard to show skeleton loader if `autoFetchLoading` is true
- This prevents flash of empty state while fetching

### 6. Update AdAnalysisCard to Handle Pre-loaded Data
- Open `src/components/dashboard/ads/AdAnalysisCard.tsx`
- Ensure component properly displays analysis when passed as props
- Add check for `autoFetchLoading` prop to show skeleton during initial load
- Verify image, text, and landing page sections render correctly when data is pre-populated
- No changes needed if component already handles this properly (verify only)

### 7. Add Error Handling for Analysis Fetch Failures
- In AdDetailDialog's `fetchExistingAnalyses` function:
  - Catch network errors and log them (don't show error to user)
  - If fetch fails, silently fall back to manual analysis trigger
  - Don't block dialog from opening if analysis fetch fails
  - Set loading states to false on error
- Add retry logic with exponential backoff (optional enhancement):
  - Retry failed fetch after 1 second
  - Max 2 retries before giving up

### 8. Update Analysis Execution Services
- Open `src/lib/analysis/analysis-service.ts`
- Review `executeBulkAnalysis`, `executeComponentAnalysis`, `executeLandingPageAnalysis` functions
- Ensure these functions return both aggregated results AND individual ad analyses
- Modify return types if needed to include `individualAnalyses: Map<adId, analysis>`
- This enables background processor to store individual results efficiently

### 9. Test Database Query Performance
- Verify that parallel `Promise.all()` queries in new API endpoint are efficient
- Check database indexes on `adInsights` table:
  - Should have index on `(competitorId, category, metricName)` for fast lookups
  - Verify in `src/lib/db/schema.ts` (lines 232-237)
- Test with 100+ ads to ensure queries remain fast (<200ms)

### 10. Run Validation Commands
- Execute TypeScript type checking to ensure no type errors
- Run development server and test end-to-end flow:
  1. Trigger bulk analysis for a competitor with multiple ads
  2. Wait for analysis to complete
  3. Open AdDetailDialog for any ad from the batch
  4. Verify analysis displays automatically without clicking button
  5. Close and re-open same ad - analysis should still be there
  6. Click "Analyze Ad" button - should show toast that analysis already exists

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compiles without errors
- `pnpm build` - Ensure application builds successfully for production
- `pnpm lint` - Run ESLint to check for code quality issues

**Manual Testing Steps:**
1. Start development server: `pnpm dev`
2. Navigate to a competitor detail page with ads
3. Trigger a bulk analysis with 5-10 ads (mix of image and text ads)
4. Wait for analysis task to complete (check AdAnalysisPanel)
5. Open AdDetailDialog for the first ad in the timeline
6. **Verify**: Analysis results appear immediately without clicking button
7. **Verify**: "Analyze Ad" button is disabled or shows "Analysis Complete"
8. Close dialog and open a different ad from the same batch
9. **Verify**: That ad's analysis also appears automatically
10. Open an ad that was NOT part of the batch analysis
11. **Verify**: No analysis shown, "Analyze Ad" button is enabled
12. Click "Analyze Ad" for the new ad
13. **Verify**: Analysis is triggered and results appear
14. Close and re-open the same ad
15. **Verify**: Analysis is still there (persisted in database)

**Database Validation:**
1. Open Drizzle Studio: `pnpm db:studio`
2. Check `ad_insights` table after running batch analysis
3. **Verify**: Individual insights exist for each ad with categories:
   - `image-ad-analysis` for image ads
   - `text-ad-analysis` for text ads
   - `landing-page-analysis` if landing pages were analyzed
4. **Verify**: `metricName` follows pattern: `{type}-analysis-{adId}`

## Notes

### Current Flow (Problem)
1. User clicks "New Analysis" in AdAnalysisPanel → triggers batch analysis
2. Background processor creates aggregated report but doesn't store individual ad analyses
3. User opens AdDetailDialog → sees no analysis
4. User clicks "Analyze Ad" → API checks database (finds nothing) → triggers new analysis
5. Result: Duplicate analysis work, poor UX

### Fixed Flow (Solution)
1. User clicks "New Analysis" in AdAnalysisPanel → triggers batch analysis
2. Background processor:
   - Creates aggregated report
   - **Stores individual ad analyses in `ad_insights` table**
3. User opens AdDetailDialog → **automatically fetches and displays existing analysis**
4. User sees results immediately without clicking anything
5. If user clicks "Analyze Ad" when analysis exists → shows toast "Already analyzed"

### Performance Considerations
- The unified `/api/ads/[id]/analysis` endpoint uses `Promise.all()` to fetch all three analysis types in parallel
- Average query time should be <100ms for database lookups (indexed queries)
- Auto-fetch in dialog adds minimal overhead (~100-200ms) which is acceptable
- Failed auto-fetch should not block dialog from opening (graceful degradation)

### Database Schema Notes
The `adInsights` table uses the following pattern to store analyses:
- **Category**: `"image-ad-analysis"` | `"text-ad-analysis"` | `"landing-page-analysis"`
- **MetricName**: `"{type}-analysis-{adId}"` (e.g., `"image-analysis-CR10435096316668280833"`)
- **Analysis Data**: Stored in JSONB columns (`imageAnalysis`, `textAnalysis`, `landingPageAnalysis`)

Existing repository methods handle these patterns correctly - no schema changes needed.

### Future Enhancements
- Add cache invalidation when ad is updated or re-analyzed
- Implement optimistic UI updates when triggering new analysis
- Add "Re-analyze" button to force new analysis even if one exists
- Show timestamp of when analysis was performed
- Add loading skeleton specific to each analysis section (image, text, landing page)
