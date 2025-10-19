# Feature: Image and Text Ad Focused Reporting System

## Metadata
prompt: `Current State

  - The application currently supports video ad analysis in AdAnalysisPanel and AdDetailDialog
  - Video ad analysis is integrated into the UI but we cannot fully analyze video ads yet

  Objective

  Create a focused reporting system for image and text ads only, while removing video ad analysis capabilities.

  Required Changes

  1. Create New Reporting API

  - Build a new API endpoint to handle image and text ad analysis requests
  - The API should accept image or text ad data and return analysis reports
  - Store analysis results in the database (linked to the report and ad records)
  - Follow the existing API patterns in the codebase

  2. Update AdAnalysisPanel Component

  - Remove video ad analysis features and UI sections
  - Keep image and text ad analysis sections
  - Integrate with the new reporting API
  - Maintain the existing UI/UX for non-video ad types

  3. Update AdDetailDialog Component

  - Remove video ad analysis option/features from the detail view
  - Ensure image and text ads still show full analysis capabilities
  - Keep the dialog clean and focused on the supported ad types

  4. Database Considerations

  - Ensure the reporting system can store and retrieve analysis data for image/text ads
  - Update any relevant schemas if needed to support the new reporting structure

  Technical Scope

  - Follow existing code patterns and architecture
  - Use the current Mastra agent system for AI analysis if applicable
  - Maintain TypeScript type safety
  - Keep the API consistent with existing endpoints

  Success Criteria

  - Image and text ads can be analyzed and generate reports
  - Video ad analysis UI is completely removed from both components
  - Reports are properly stored and retrievable
  - No broken references or orphaned code remains`

## Feature Description
This feature implements a streamlined reporting system focused exclusively on image and text advertisements, while removing all video ad analysis capabilities from the UI. The system will provide a unified API endpoint for triggering batch analysis of image and text ads, generate comprehensive reports stored in the database, and present results through a simplified UI without video-related features.

The new reporting API will accept requests to analyze multiple image and text ads simultaneously, execute AI-powered analysis using existing Mastra tools, generate structured reports with insights, and link analyzed ads to reports via the existing junction table architecture.

## User Story
As a marketing analyst
I want to analyze and generate reports for image and text advertisements only
So that I can focus on the ad formats we can effectively analyze without being distracted by unsupported video ad features

## Problem Statement
The current application includes video ad analysis UI and features throughout AdAnalysisPanel and AdDetailDialog, but the video analysis capabilities are incomplete and not fully functional. This creates user confusion and clutters the interface with features that don't work properly. Additionally, there's no unified batch reporting system for image and text ads - users can only analyze ads one-by-one through individual API calls.

## Solution Statement
We will create a new batch reporting API endpoint (`/api/analyze-image-text-ads`) that accepts multiple ad IDs and generates comprehensive reports for image and text ads. We will remove all video ad analysis UI elements from AdAnalysisPanel and AdDetailDialog, simplifying the interface to show only functional features. The reporting system will leverage existing analysis tools (`imageAdAnalysis`, `textAdAnalysis`) and database structures (reports, reportAds, adInsights) to store and retrieve results efficiently.

## Relevant Files
Use these files to implement the feature:

### API Routes
- `src/app/api/analyze-image-text-ads/route.ts` - **NEW FILE** - Main batch reporting API endpoint
- `src/app/api/analyze-image-ad/route.ts` - Existing individual image analysis (reference for patterns)
- `src/app/api/analyze-text-ad/route.ts` - Existing individual text analysis (reference for patterns)
- `src/app/api/analyze-ads/route.ts` - Existing bulk analysis orchestrator (reference for async patterns)

### Components
- `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx` - Remove video analysis sections, integrate new reporting API
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Remove video analysis button and related UI elements
- `src/components/dashboard/ads/AdAnalysisCard.tsx` - Update to hide video analysis results display
- `src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx` - Update to filter out video ads from selection

### Database & Repositories
- `src/lib/db/schema.ts` - Verify adInsights table supports both imageAnalysis and textAnalysis (already present)
- `src/lib/db/repositories/reports.ts` - Use existing create/getWithAds methods for report storage
- `src/lib/db/repositories/ad-insights.ts` - Use existing methods for storing individual analysis results

### Analysis Services
- `src/lib/analysis/background-processor.ts` - **UPDATE** - Add image/text batch analysis execution logic
- `src/lib/analysis/analysis-service.ts` - **UPDATE** - Create new analysis executor for image/text batch processing

### Mastra Agents & Tools
- `src/mastra/agents/image-text-report-agent.ts` - **NEW FILE** - Specialized agent for batch image/text analysis
- `src/mastra/agents/index.ts` - **UPDATE** - Export new agent
- `src/mastra/tools/image-ad-analysis.ts` - Existing tool used by new agent
- `src/mastra/tools/text-ad-analysis.ts` - Existing tool used by new agent
- `src/mastra/index.ts` - Verify agent registration

### Types
- `src/lib/dashboard/types.ts` - Verify ImageAdAnalysisResult and TextAdAnalysisResult types
- `src/lib/analysis/types.ts` - **UPDATE** - Add ImageTextBatchAnalysisResult type and Zod schema

## Implementation Plan

### Phase 1: Foundation
Create the core API infrastructure and update type definitions to support batch image/text ad analysis. This includes defining new result types, setting up the API route structure, and ensuring database schema compatibility.

### Phase 2: Core Implementation
Implement the batch reporting API endpoint with full analysis execution logic, including parallel processing of image and text ads, aggregation of results, and report generation. Update the background processor to handle image/text batch analysis tasks.

### Phase 3: Integration
Remove video ad analysis from UI components (AdAnalysisPanel and AdDetailDialog), integrate the new reporting API, and update ad selection forms to exclude video ads from image/text analysis workflows.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create New Analysis Types and Schemas
- Open `src/lib/analysis/types.ts`
- Add `ImageTextBatchAnalysisResult` interface with fields:
  - `imageAdsAnalyzed: number` - count of image ads
  - `textAdsAnalyzed: number` - count of text ads
  - `imageInsights`: aggregated visual analysis (text_extraction_summary, brand_consistency, visual_patterns)
  - `textInsights`: aggregated text analysis (messaging_themes, value_prop_patterns, keyword_analysis)
  - `crossFormatComparison`: object comparing image vs text ad effectiveness
  - `keyInsights: string[]` - top insights across all ads
  - `recommendations: string[]` - actionable recommendations
  - `patterns`: common patterns across both formats
- Create Zod schema `ImageTextBatchAnalysisResultSchema` for structured output validation
- Export both type and schema

### 2. Create Image/Text Batch Report Agent
- Create file `src/mastra/agents/image-text-report-agent.ts`
- Define `ImageTextReportAgentState` Zod schema with fields:
  - `imageAds: z.array(z.object({}).passthrough())` - image ads to analyze
  - `textAds: z.array(z.object({}).passthrough())` - text ads to analyze
  - `competitorName: z.string()`
  - `analysisProgress: z.number()` - tracking progress
  - `imageResults: z.array(z.object({}).passthrough())` - individual image analysis results
  - `textResults: z.array(z.object({}).passthrough())` - individual text analysis results
  - `aggregatedResult: z.object({}).passthrough().optional()` - final batch analysis
- Create `imageTextReportAgent` instance:
  - Name: "image_text_report_agent"
  - Model: `openai("gpt-4o")`
  - Tools: Provide `imageAdAnalysis` and `textAdAnalysis` tools
  - Instructions: Guide agent to analyze each ad, aggregate results, identify cross-format patterns
  - Memory: Enable working memory with `ImageTextReportAgentState` schema
- Export agent

### 3. Register New Agent
- Open `src/mastra/agents/index.ts`
- Import `imageTextReportAgent` from `./image-text-report-agent`
- Export the agent: `export { imageTextReportAgent }`
- Verify it's available in mastra instance

### 4. Implement Batch Analysis Service Function
- Open `src/lib/analysis/analysis-service.ts`
- Create `executeImageTextBatchAnalysis` function accepting `ads: Ad[]`, `competitorName: string`
- Filter ads into `imageAds` (adType === 'image') and `textAds` (adType === 'text')
- Get agent: `const agent = mastra.getAgent('image_text_report_agent')`
- Build prompt with ad data and instructions to analyze and aggregate
- Call agent with structured output:
  ```typescript
  const response = await agent.generate(prompt, {
    structuredOutput: { schema: ImageTextBatchAnalysisResultSchema },
    maxSteps: 5 // Allow multiple steps for tool calling
  });
  ```
- Extract and return `response.object as ImageTextBatchAnalysisResult`
- Add comprehensive error handling and logging

### 5. Update Background Processor
- Open `src/lib/analysis/background-processor.ts`
- Import `executeImageTextBatchAnalysis` from analysis service
- Add new case for `analysisType === 'image-text-batch'` in the if/else analysis type conditional
- Implementation:
  ```typescript
  } else if (analysisType === 'image-text-batch') {
    reportType = "Image & Text Analysis";
    reportName = `Image & Text Analysis - ${competitorName} (${ads.length} ads)`;
    logger.info("[Background Processor] Executing image/text batch analysis");
    analysisResult = await executeImageTextBatchAnalysis(ads, competitorName);
    insights = analysisResult.keyInsights || [];
  }
  ```
- After analysis completes, store individual ad insights in `adInsights` table
- Follow existing pattern from bulk-ads analysis for report creation

### 6. Create New Batch Reporting API Endpoint
- Create file `src/app/api/analyze-image-text-ads/route.ts`
- Implement POST handler accepting: `competitorId`, `competitorName`, `adIds[]`
- Validate request using Zod schema (require non-empty adIds array)
- Extract userId from session (use `getUserId()` helper)
- Validate all adIds belong to image or text ads only (query database)
- Return 400 error if any video ads are included
- Create analysis task record with status "pending"
- Trigger background processing via `startBackgroundAnalysis`
- Return task ID and polling endpoint immediately
- Implement GET handler for checking existing batch reports by competitorId

### 7. Update BulkAnalysisForm Component
- Open `src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx`
- In `fetchAds` function, add filter: `ad.adType !== 'video'`
- Update ad count display to reflect only image and text ads
- Add helper text: "Only image and text ads can be analyzed"
- Ensure selectedAdIds only contains image/text ad IDs

### 8. Update ComponentAnalysisForm Component
- Open `src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx`
- Add filter when fetching ads: `ad.adType !== 'video'`
- Update UI text to clarify image/text ads only
- Prevent video ad selection in ad picker

### 9. Remove Video Analysis from AdAnalysisPanel
- Open `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`
- Remove all references to video ad analysis in analysis type descriptions (lines 560-567)
- Update "Analysis Type Info" accordion to remove video-related text
- Ensure BulkAnalysisForm and ComponentAnalysisForm properly filter video ads
- Remove any video-specific validation logic
- Keep only image and text ad analysis workflows

### 10. Remove Video Analysis from AdDetailDialog
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Remove `analyzeVideo` function (lines 132-177)
- Remove `analysis` state and related useState hooks for video analysis (line 66)
- Remove `analysisLoading` and `analysisError` states for video (lines 67-68)
- In `analyzeAd` function (lines 336-347), remove video ad case entirely
- Remove video analysis button from "Analyze Ad" button conditional (lines 770-772)
- Update button to only show for image and text ads
- Remove video-specific summary section (lines 482-489)
- Remove YouTube metadata fetching logic (lines 103-114)
- Remove YouTube view count display (lines 417-422)

### 11. Update AdAnalysisCard Component
- Open `src/components/dashboard/ads/AdAnalysisCard.tsx`
- Remove `analysis` prop (VideoAnalysisResult)
- Remove `loading` and `error` props for video analysis
- Remove video analysis display section entirely
- Keep only image and text analysis sections
- Ensure proper TypeScript typing without video types

### 12. Update Analysis Request Types
- Open `src/lib/dashboard/types.ts`
- Update `AnalysisType` to remove video-related types if any exist
- Ensure `AnalysisRequest` interface supports image/text batch requests
- Verify `AnalysisResults` union type includes `ImageTextBatchAnalysisResult`

### 13. Add Validation to Existing Analyze Endpoints
- Open `src/app/api/analyze-ads/route.ts`
- Add comment noting this endpoint will be deprecated in favor of type-specific endpoints
- Consider adding validation to reject video ad analysis requests (return 400 error)

### 14. Test Database Schema Compatibility
- Verify `adInsights` table has `imageAnalysis` and `textAnalysis` JSONB columns (already exists)
- Verify `reports` table can store image/text batch results in `results` JSONB column
- No migrations needed - existing schema is compatible

## Testing Strategy

### Unit Tests
- Test `imageTextReportAgent` can analyze image and text ads using tools
- Test `executeImageTextBatchAnalysis` function with mixed image and text ads
- Test agent structured output matches `ImageTextBatchAnalysisResultSchema`
- Test that video ads are properly filtered from BulkAnalysisForm
- Test API validation rejects requests with video ad IDs
- Test batch analysis aggregates results correctly
- Test report creation links all analyzed ads via reportAds junction table
- Test agent working memory state management throughout analysis

### Integration Tests
- Submit batch analysis request via `/api/analyze-image-text-ads`
- Verify task creation and status polling
- Confirm background processor executes analysis
- Validate report stored with correct structure
- Check all ad insights are created in adInsights table
- Verify UI updates to remove video analysis options

### Edge Cases
- Empty adIds array (should return 400 error)
- AdIds containing only video ads (should return 400 error)
- AdIds containing mix of video/image/text (should filter video and process image/text)
- Single image ad batch (should work)
- Single text ad batch (should work)
- Large batch of 50+ ads (should handle gracefully)
- Competitor with no image or text ads (should show appropriate message)
- Analysis task fails mid-processing (should mark task as failed)

## Acceptance Criteria
- ✅ New API endpoint `/api/analyze-image-text-ads` accepts batch requests for image and text ads
- ✅ API validates and rejects requests containing video ad IDs with clear error message
- ✅ Background processor executes batch analysis and stores results in reports table
- ✅ Individual ad insights stored in adInsights table with proper foreign key relationships
- ✅ Report links to analyzed ads via reportAds junction table
- ✅ AdAnalysisPanel no longer displays video analysis options or UI elements
- ✅ AdDetailDialog removes "Analyze Video" button and video analysis sections
- ✅ BulkAnalysisForm filters out video ads from selection automatically
- ✅ ComponentAnalysisForm excludes video ads from analysis options
- ✅ No broken TypeScript references to removed video analysis code
- ✅ All existing image and text ad analysis functionality continues to work
- ✅ Reports page displays new image/text batch analysis reports correctly

## Validation Commands
Execute these commands to validate the feature is complete:

**Build and Type Check:**
```bash
pnpm tsc --noEmit
```
Ensure no TypeScript errors related to removed video analysis types.

**Verify No Orphaned Video Analysis References:**
```bash
grep -r "analyzeVideo" src/components/dashboard/
grep -r "VideoAnalysisResult" src/components/dashboard/
grep -r "analyze-video-ad" src/components/dashboard/
```
Should return no results in dashboard components (API routes are OK).

**Check Database Schema:**
```bash
pnpm db:studio
```
Open Drizzle Studio and verify:
- `adInsights` table has `imageAnalysis` and `textAnalysis` columns
- `reports` table exists with `results` JSONB column
- `reportAds` junction table exists

**Run Development Server:**
```bash
pnpm dev
```
Navigate to competitor detail page and verify:
- "New Analysis" dialog shows only image/text analysis options
- No video-related analysis options appear
- Ad selection forms filter out video ads

**Test Batch Analysis API:**
```bash
curl -X POST http://localhost:3000/api/analyze-image-text-ads \
  -H "Content-Type: application/json" \
  -d '{
    "competitorId": "test-competitor-id",
    "competitorName": "Test Competitor",
    "adIds": ["image-ad-id-1", "text-ad-id-1"]
  }'
```
Should return task ID and 200 status.

**Test Video Ad Rejection:**
```bash
curl -X POST http://localhost:3000/api/analyze-image-text-ads \
  -H "Content-Type: application/json" \
  -d '{
    "competitorId": "test-competitor-id",
    "competitorName": "Test Competitor",
    "adIds": ["video-ad-id-1"]
  }'
```
Should return 400 error with message about video ads not supported.

**Verify Report Generation:**
After triggering analysis, check:
```bash
# Use task ID from POST response
curl http://localhost:3000/api/analysis-tasks/{taskId}
```
Wait for status "completed", then verify report created:
```bash
curl http://localhost:3000/api/reports?competitorId={competitorId}
```

## Notes
### Agent Architecture Decision
We're creating a specialized `imageTextReportAgent` rather than extending the existing `analysisAgent` because:
1. **Separation of concerns**: The existing agent handles bulk/component/landing page analysis; this agent focuses specifically on image/text batch reporting
2. **Tool orchestration**: The new agent needs to call `imageAdAnalysis` and `textAdAnalysis` tools for each ad, then synthesize results
3. **Specialized instructions**: Image and text ads have unique characteristics that require format-specific analysis prompts
4. **Working memory**: The agent maintains state across multiple tool calls (analyzing each ad sequentially or in parallel)
5. **Scalability**: Dedicated agent can be optimized for batch processing without affecting other analysis types

### Implementation Considerations
- The existing `analyze-image-ad` and `analyze-text-ad` APIs handle individual ad analysis and are kept for single-ad use cases
- The new batch API consolidates multiple analyses into a single report for efficiency
- The new agent will use `maxSteps > 1` to allow tool calling for each ad in the batch
- Background processing prevents API timeouts when analyzing large batches
- Polling mechanism allows frontend to track progress of long-running analyses

### Future Enhancements
- Add progress tracking for individual ad analysis within batch (e.g., "Analyzing ad 5 of 20...")
- Implement retry logic for failed individual ad analyses within a batch
- Add ability to compare multiple image/text batch reports
- Create visualization components for batch analysis results
- Add export functionality (PDF/CSV) for batch reports

### Database Performance
- The `adInsights` table uses indexes on `competitorId` for efficient querying
- The `reportAds` junction table has composite index on `reportId` and `adId`
- For large batches (100+ ads), consider implementing pagination in results display

### Migration Path
- Existing video ad data remains in database but is not analyzed
- Users with saved video ad bookmarks/filters will need to be notified
- Consider adding a banner message: "Video ad analysis is temporarily unavailable. Focus on image and text ads for comprehensive insights."

### Code Cleanup Checklist
After implementation, verify removal of:
- [ ] Video analysis functions in AdDetailDialog
- [ ] Video analysis state management hooks
- [ ] Video-related UI sections and buttons
- [ ] Video analysis result display components
- [ ] YouTube metadata fetching logic
- [ ] Video-specific validation and error handling
- [ ] Unused imports related to video analysis
