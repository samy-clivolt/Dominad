# Feature: AI-Powered Video Ad Analysis

## Metadata
prompt: `
# Objective

Analysis of the Ad by an AI agent by the marketing point of view.

## High Level Plan

Just after the ads are scraped and displayed inside of his dialog box, we call the agent to analyze the ad and the analysis is save in the database.
The analysis is done by calling the tool `video-analysis-advanced` and the output is saved in the database.
The analysis will give us a structured output defined in the tool `video-analysis-advanced`.

### Instructions

1. Call the tool `video-analysis-advanced` with the args:
   - videoSource: The URL of the video to analyze

IMPORTANT : use the example in the ai_docs/apis/mastra-tools-api.md to call the tool.

2. Save the output :

   - in the database as a json object inside of the ad_insights table :

### Table Columns:

| column_name | data_type | is_nullable | column_default | foreign_key |
|-------------|-----------|-------------|----------------|-------------|
| id | TEXT | NO | NULL | EMPTY |
| competitor_id | TEXT | NO | NULL | competitors(id) |
| metric_name | TEXT | NO | NULL | EMPTY |
| value | INTEGER | NO | NULL | EMPTY |
| previous_value | INTEGER | NO | NULL | EMPTY |
| trend | TEXT | NO | NULL | EMPTY |
| period | TEXT | NO | NULL | EMPTY |
| category | TEXT | NO | NULL | EMPTY |
| created_at | TEXT | NO | datetime('now') | EMPTY |
| ai_analysis | JSONB | NO | NULL | EMPTY | -> the output of the tool `video-analysis-advanced`


3. Update the dialog box with the analysis : use shadcn components like `Card` and `CardContent` and use the same layout as the other cards.
`

## Feature Description
This feature implements AI-powered marketing analysis of video advertisements using Google Gemini 2.5 Pro via the `video-analysis-advanced` Mastra tool. When a video ad is displayed in the Ad Detail Dialog, the system automatically triggers a comprehensive analysis that examines the video from a marketing perspective, extracting insights about creative strategy, target audience, messaging, visual elements, and competitive advantages. The analysis results are stored in the database and displayed in a structured, user-friendly format within the ad detail view.

The analysis leverages the existing `video-analysis-advanced` tool (located in `src/mastra/tools/video-analysis-advanced.ts`) which uses Google's Gemini 2.5 Pro model to analyze YouTube videos and extract detailed marketing insights including:
- Comprehensive video summary
- Key marketing messages and selling points
- Visual elements and creative execution
- Text on screen and CTAs
- Target audience analysis
- Emotional tone and progression
- Marketing strategies and techniques
- Competitive advantages
- Brand elements and identity

## User Story
As a **marketing analyst tracking competitor ads**
I want to **automatically receive AI-powered analysis of video advertisements**
So that **I can quickly understand the marketing strategy, messaging, and creative techniques used by competitors without manually reviewing each video**

## Problem Statement
Currently, when users scrape and view competitor video ads in Dominad, they must manually watch and analyze each video to understand:
- What marketing messages and value propositions are being communicated
- Who the target audience is
- What creative techniques and emotional appeals are being used
- What makes the ad effective or unique
- What brand elements and visual identity are present

This manual process is time-consuming and inconsistent, making it difficult to scale competitive analysis across multiple competitors and campaigns. There's no structured way to capture and compare marketing insights across different ads.

## Solution Statement
Implement an automated AI analysis system that:
1. **Automatically triggers** when a video ad is opened in the Ad Detail Dialog
2. **Calls the Mastra `video-analysis-advanced` tool** with the video URL to perform comprehensive marketing analysis
3. **Stores the structured analysis** in the `ad_insights` table with the `ai_analysis` JSONB column
4. **Displays the analysis** in a clean, organized format within the Ad Detail Dialog using shadcn Card components
5. **Handles loading states** gracefully while analysis is in progress
6. **Provides error handling** for failed analyses or missing video URLs

The solution uses the existing video analysis infrastructure and integrates it seamlessly into the ad viewing workflow, providing instant marketing insights without requiring manual analysis.

## Relevant Files

### Existing Files to Modify

- **`src/components/dashboard/ads/AdDetailDialog.tsx`** - The main dialog component that displays ad details. We'll add:
  - State management for analysis results and loading state
  - API call to trigger video analysis when dialog opens
  - New UI section to display analysis results in Card components
  - Error handling for analysis failures

- **`src/lib/db/schema.ts`** - Database schema definitions. We'll verify:
  - The `ai_analysis` JSONB column exists in the `ad_insights` table
  - Type definitions are exported properly

- **`src/lib/db/repositories/ad-insights.ts`** - Repository for ad insights CRUD operations. We'll add:
  - New function to create insight with AI analysis data
  - Query function to retrieve analysis by ad/creative ID
  - Proper typing for JSONB analysis field

- **`src/app/api/ad-insights/route.ts`** - API endpoint for ad insights. We'll extend:
  - Update validation schema to accept `ai_analysis` JSONB field
  - Support for querying insights by ad/creative ID

- **`src/lib/dashboard/types.ts`** - Type definitions. We'll add:
  - Type for video analysis result structure
  - Extended AdInsight type with optional `aiAnalysis` field

### New Files to Create

- **`src/app/api/analyze-video-ad/route.ts`** - New API endpoint that:
  - Receives ad/creative ID and video URL
  - Calls the Mastra `video-analysis-advanced` tool
  - Saves the analysis results to the `ad_insights` table
  - Returns the analysis to the frontend

- **`src/components/dashboard/ads/AdAnalysisCard.tsx`** - New component that:
  - Displays the AI analysis results in a structured format
  - Uses shadcn Card, CardHeader, CardContent components
  - Organizes analysis sections (summary, key messages, visual elements, etc.)
  - Handles loading and error states
  - Supports collapsible sections for better UX

## Implementation Plan

### Phase 1: Foundation
First, we need to establish the database schema and API infrastructure:
1. Verify the `ai_analysis` JSONB column exists in the `ad_insights` table schema
2. Create TypeScript types for the video analysis structure
3. Update the ad-insights repository to handle JSONB analysis data
4. Create the API endpoint for triggering video analysis

### Phase 2: Core Implementation
Next, implement the analysis logic and Mastra tool integration:
1. Create the `/api/analyze-video-ad` endpoint that calls the Mastra tool
2. Implement error handling for missing videos, API failures, and invalid data
3. Save analysis results to the database with proper competitor and ad associations
4. Test the end-to-end flow from API call to database storage

### Phase 3: Integration
Finally, integrate the analysis into the UI:
1. Create the `AdAnalysisCard` component with structured display of analysis results
2. Update `AdDetailDialog` to trigger analysis when opened
3. Add loading states and error handling to the UI
4. Ensure responsive design and good UX for long analysis content
5. Test the complete user flow from opening dialog to viewing analysis

## Step by Step Tasks

### 1. Verify Database Schema and Create Types
- Check that `ad_insights` table has `ai_analysis` JSONB column by reading the migration file
- If the column doesn't exist, create a new migration to add it
- Create TypeScript type `VideoAnalysisResult` in `src/lib/dashboard/types.ts` matching the output of `video-analysis-advanced` tool
- Export the type from types file
- Update `AdInsight` interface to include optional `aiAnalysis?: VideoAnalysisResult` field

### 2. Update Ad Insights Repository
- Open `src/lib/db/repositories/ad-insights.ts`
- Add new function `getByAdId` to retrieve insights for a specific ad/creative ID
- Update the `create` function to accept the `ai_analysis` JSONB field
- Add new function `createVideoAnalysisInsight` specifically for storing video analysis
- Ensure proper typing for all JSONB fields

### 3. Update Ad Insights API Endpoint
- Open `src/app/api/ad-insights/route.ts`
- Update the `createAdInsightSchema` to include optional `ai_analysis` field of type `z.record(z.any())` for JSONB
- Add query parameter support for filtering by `adId` in GET handler
- Test that the endpoint can accept and return JSONB data

### 4. Create Video Analysis API Endpoint
- Create new file `src/app/api/analyze-video-ad/route.ts`
- Implement POST handler that accepts `{ adId: string, videoUrl: string, competitorId: string }`
- Import the Mastra instance and get the `video-analysis-advanced` tool
- Call `tool.execute({ args: { videoSource: videoUrl } })` using the example from `ai_docs/apis/mastra-tools-api.md`
- Parse the tool response and extract the analysis data
- Save to database using the ad-insights repository with:
  - `competitorId` from request
  - `metricName`: "video-analysis"
  - `category`: "ai-marketing-analysis"
  - `value`: 1 (indicating analysis complete)
  - `previousValue`: 0
  - `trend`: "up"
  - `period`: current ISO date
  - `ai_analysis`: the full analysis JSONB object
- Return the created insight with analysis data
- Add comprehensive error handling for tool failures, database errors, and validation issues

### 5. Create AdAnalysisCard Component
- Create new file `src/components/dashboard/ads/AdAnalysisCard.tsx`
- Import shadcn components: Card, CardHeader, CardTitle, CardDescription, CardContent
- Import Badge, Separator, Accordion components for structured display
- Create component that accepts `analysis: VideoAnalysisResult` and `loading: boolean` props
- Display sections for:
  - Summary (full text)
  - Key Messages (bulleted list)
  - Visual Elements (expandable list with Accordion)
  - Text on Screen (chips/badges)
  - Target Audience (descriptive text with icon)
  - Emotional Tone (with color-coded badge)
  - Marketing Insights (formatted text)
  - Competitive Advantages (highlighted text)
  - Brand Elements (list with icons)
- Add loading skeleton state using shadcn Skeleton component
- Add error state display
- Ensure responsive design with proper spacing

### 6. Integrate Analysis into AdDetailDialog
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Add state: `const [analysis, setAnalysis] = useState<VideoAnalysisResult | null>(null)`
- Add state: `const [analysisLoading, setAnalysisLoading] = useState(false)`
- Add state: `const [analysisError, setAnalysisError] = useState<string | null>(null)`
- Create `useEffect` hook that triggers when dialog opens and ad has a video URL
- In the effect, call `/api/analyze-video-ad` with ad ID, video URL, and competitor ID
- Handle response and update state accordingly
- Add the `AdAnalysisCard` component to the dialog layout (after the Charts Section)
- Pass analysis data, loading state, and error state to the component
- Only render the analysis section for video ads (check `ad.adType === 'video'`)

### 7. Add Error Handling and Edge Cases
- Handle case where video URL is missing (show appropriate message)
- Handle case where analysis has already been performed (check database first before calling API)
- Add retry mechanism for failed analysis attempts
- Log all errors to the application logger
- Add user-facing error messages that are helpful and actionable
- Consider rate limiting for the analysis API to prevent abuse

### 8. Optimize Performance
- Cache analysis results in the component to avoid re-fetching on dialog close/open
- Consider adding a "Refresh Analysis" button for re-analyzing if needed
- Lazy load the analysis (trigger on user interaction) instead of automatically on dialog open
- Add database index on `ad_insights` table for efficient querying by `competitorId` and `category`

### 9. Add Loading States and UI Polish
- Add skeleton loaders for analysis sections while loading
- Add smooth transitions when analysis loads
- Ensure text is readable and properly formatted
- Add tooltips for complex terms
- Make long lists collapsible/expandable
- Add copy-to-clipboard functionality for analysis text
- Ensure proper spacing and alignment with existing dialog sections

### 10. Testing and Validation
- Test with various video URLs (YouTube, direct URLs)
- Test with missing video URLs
- Test with invalid ad IDs
- Test error scenarios (API failures, network issues)
- Test loading states and transitions
- Test responsive design on mobile and tablet
- Test with real competitor ad data
- Verify database records are created correctly

## Testing Strategy

### Unit Tests
- **Repository Tests**: Test `ad-insights` repository functions for creating and retrieving analysis data
- **API Endpoint Tests**: Test `/api/analyze-video-ad` with valid and invalid inputs
- **Type Safety Tests**: Ensure VideoAnalysisResult type matches the tool output schema
- **Component Tests**: Test AdAnalysisCard component with various analysis data structures

### Integration Tests
- **End-to-End Flow**: Test complete flow from opening dialog → API call → tool execution → database save → UI display
- **Database Integration**: Verify JSONB data is stored and retrieved correctly
- **Mastra Tool Integration**: Test that the video-analysis-advanced tool is called with correct parameters

### Edge Cases
- **Missing Video URL**: Ad has no video URL - should show appropriate message
- **Invalid Video URL**: Malformed URL - should handle gracefully with error message
- **API Timeout**: Analysis takes too long - should timeout and show retry option
- **Duplicate Analysis**: Analysis already exists for ad - should retrieve from database instead of re-analyzing
- **Large Analysis Data**: Very long analysis results - should handle scrolling and performance
- **Failed Tool Execution**: Gemini API fails - should capture error and display user-friendly message
- **Non-YouTube Videos**: Direct video URLs - should handle if tool supports them
- **Concurrent Requests**: Multiple users analyzing same ad - should handle race conditions
- **Database Errors**: Failed to save analysis - should retry or inform user

## Acceptance Criteria
- [ ] When a user opens the Ad Detail Dialog for a video ad, the system automatically triggers AI analysis
- [ ] The analysis call uses the `video-analysis-advanced` Mastra tool with the video URL
- [ ] Analysis results are saved to the `ad_insights` table with proper foreign keys and JSONB data
- [ ] The Ad Detail Dialog displays the analysis in a structured, readable format using shadcn Card components
- [ ] Loading states are displayed while analysis is in progress (skeleton loaders)
- [ ] Error states are handled gracefully with user-friendly messages
- [ ] The analysis includes all fields from the tool output: summary, key_messages, visual_elements, text_on_screen, call_to_action, target_audience, emotional_tone, marketing_insights, competitive_advantages, duration, brand_elements
- [ ] Analysis results are cached to avoid re-analyzing the same ad repeatedly
- [ ] The UI is responsive and works well on desktop, tablet, and mobile devices
- [ ] Only video ads trigger the analysis (text and image ads are skipped)
- [ ] Database queries are optimized with proper indexing
- [ ] All errors are logged to the application logger for debugging
- [ ] The feature works with YouTube video URLs (primary use case)
- [ ] The analysis section integrates seamlessly with the existing Ad Detail Dialog layout

## Validation Commands
Execute these commands to validate the feature is complete:

- `pnpm tsc --noEmit` - Verify TypeScript compilation succeeds with no errors
- `sqlite3 dev.db "SELECT name FROM sqlite_master WHERE type='table' AND name='ad_insights';"` - Verify ad_insights table exists
- `sqlite3 dev.db "PRAGMA table_info(ad_insights);"` - Verify ai_analysis JSONB column exists
- `pnpm lint` - Ensure code follows linting rules
- `pnpm build` - Build the application successfully
- Manual testing:
  - Open Dominad at `http://localhost:3000`
  - Navigate to a competitor detail page with video ads
  - Open the Ad Detail Dialog for a video ad
  - Verify the analysis section appears with loading state
  - Wait for analysis to complete and verify results display correctly
  - Test with ads that have no video URL and verify appropriate message
  - Test error handling by temporarily disabling the Gemini API key

## Notes

### Dependencies
- **Google Gemini API**: Requires `GOOGLE_API_KEY` environment variable to be set for the video analysis tool to work
- **yt-dlp**: Required for downloading YouTube videos (should already be installed per README.md)
- **Mastra**: The `video-analysis-advanced` tool is already implemented in `src/mastra/tools/video-analysis-advanced.ts`
- **Existing shadcn components**: Card, CardHeader, CardContent, Badge, Accordion, Separator, Skeleton

### Database Schema Consideration
The `ai_analysis` column in the `ad_insights` table uses JSONB type, which in SQLite (LibSQL) is stored as TEXT but can contain JSON data. The schema already includes this column based on the provided table structure.

### Performance Considerations
- Video analysis using Gemini can take 30-60 seconds depending on video length
- Consider implementing a job queue for analysis in future iterations to avoid blocking the UI
- For now, use client-side loading states to indicate progress
- Cache analysis results aggressively to avoid re-processing

### Future Enhancements
- Add batch analysis capability to analyze multiple ads at once
- Add comparison view to compare analyses across different ads
- Add trend analysis to track how competitor messaging changes over time
- Add export functionality to download analysis as PDF or CSV
- Add AI-powered recommendations based on analysis
- Integrate analysis into the reports system
- Add support for analyzing text and image ads (different analysis approach)
- Add webhook to trigger analysis when new ads are scraped

### Mastra Tool Integration Pattern
Per the example in `ai_docs/apis/mastra-tools-api.md`, the tool should be called as:
```typescript
const result = await tool.execute({
  args: {
    videoSource: "https://www.youtube.com/watch?v=VIDEO_ID",
  },
});
```

The tool returns:
```typescript
{
  success: boolean;
  analysis?: VideoAnalysisResult;
  error?: string;
}
```

### Important Notes
- Only trigger analysis for ads where `ad.platform === 'YouTube'` or `ad.adType === 'video'`
- Check if analysis already exists before calling the API to avoid duplicate processing
- The competitor ID is needed to properly associate the insight with the competitor
- Store the analysis with `category: "ai-marketing-analysis"` for easy filtering
- Use `metricName: "video-analysis"` as a consistent identifier
