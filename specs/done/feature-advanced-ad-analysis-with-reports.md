# Feature: Advanced Ad Analysis with Multi-Type Reports

## Metadata
prompt: `Update the AdAnalysisPanel component to let the user choose the type of analysis :

- full Analysis (analysis based on multiple ads together -> the user can choose the ads by filtering them by region, lenghtness of activity, number of impressions)
- Analysis based on a specific aspect of component inside of the AdAnalysisCard component
- Analysis based on a the full LandingPageAnalysisCard component

On the server side, we will use a Mastra Agent to do the analysis, you will need to create the agent and some dynamic prompts to pass the type of analysis (each analysis will have a specific prompt) and all the ads to analyze as a variable too.

We will save the analysis in the database and display it in the ReportPreviewCard and of course in the src/app/dashboard/reports/page.tsx
Each analysis will be saved as a report in the database and in the reports table each report will get a proper type of analysis, name of the competitor, date of the creation of the report, and all the informations relevant to the analysis.`

## Feature Description
This feature transforms the existing AdAnalysisPanel into a comprehensive AI-powered analysis system that allows users to generate three distinct types of ad analysis reports:

1. **Bulk Analysis**: Aggregate analysis of multiple ads with customizable filters (region, activity duration, impression counts)
2. **Component-Specific Analysis**: Deep dive into specific aspects from AdAnalysisCard (hook analysis, CTA analysis, messaging analysis, etc.)
3. **Landing Page Analysis**: Complete analysis based on LandingPageAnalysisCard data (value proposition, promotions, social proof, etc.)

The system will leverage a new Mastra Agent with dynamic prompts to generate comprehensive reports that are stored in a new database table and displayed throughout the application. Each report will include metadata (competitor name, analysis type, creation date) and detailed analysis results.

## User Story
As a marketing analyst tracking competitor advertisements
I want to generate different types of AI-powered analysis reports on competitor ads
So that I can gain strategic insights from bulk ad patterns, specific creative elements, or landing page strategies to improve my own marketing campaigns

## Problem Statement
Currently, the AdAnalysisPanel only triggers basic analysis tasks without generating comprehensive, reusable reports. Users cannot:
- Compare multiple ads at once to identify patterns
- Focus analysis on specific creative aspects (hooks, CTAs, messaging)
- Generate reports that combine ad creative analysis with landing page data
- Store and reference analysis reports over time for trend analysis
- Filter ads before analysis to focus on specific segments

This limits the strategic value of the AI analysis capabilities and prevents users from building a knowledge base of competitor insights.

## Solution Statement
Implement a multi-type analysis system with:
1. **Enhanced UI**: Updated AdAnalysisPanel with analysis type selection, ad filtering (region, impressions, date range), and specific aspect selection
2. **New Mastra Agent**: Dedicated analysis agent with dynamic prompt generation for each analysis type
3. **Database Layer**: New reports table with comprehensive schema to store analysis metadata and results
4. **Report Display**: Enhanced ReportPreviewCard and reports page to display analysis reports with proper categorization

The solution uses existing infrastructure (ad_insights, ad_creatives, AdAnalysisCard, LandingPageAnalysisCard) while adding new capabilities for report generation and management.

## Relevant Files
Use these files to implement the feature:

### Files to Modify

- **src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx** - Main UI component that will be extended with new analysis types, ad filtering, and aspect selection
- **src/components/dashboard/competitor-detail/ReportPreviewCard.tsx** - Will display generated analysis reports with proper type badges and insights
- **src/app/dashboard/reports/page.tsx** - Will fetch and display analysis reports from the database
- **src/components/dashboard/reports/columns.tsx** - Will be updated to show new report types and analysis-specific metadata
- **src/lib/dashboard/types.ts** - Add new analysis types, filter options, and report schema types
- **src/lib/db/schema.ts** - Add new reports table schema with proper indexes and relations
- **src/lib/db/repositories/ad-insights.ts** - May need minor adjustments for querying ads with filters

### New Files

#### Core Analysis Infrastructure
- **src/mastra/agents/analysis-agent.ts** - New Mastra agent dedicated to ad analysis with working memory for multi-step analysis
- **src/mastra/tools/bulk-ad-analysis.ts** - Tool for analyzing multiple ads together with pattern detection
- **src/mastra/tools/component-analysis.ts** - Tool for focused analysis of specific creative aspects
- **src/mastra/tools/landing-page-analysis-tool.ts** - Tool for comprehensive landing page analysis
- **src/lib/db/repositories/reports.ts** - Complete CRUD operations for the reports table

#### API Routes
- **src/app/api/analyze-ads/route.ts** - Main API endpoint for triggering ad analysis (POST) and retrieving results (GET)
- **src/app/api/reports/route.ts** - API endpoint for fetching all reports with filtering (GET)
- **src/app/api/reports/[id]/route.ts** - API endpoint for fetching a single report by ID (GET)

#### Utilities
- **src/lib/analysis/prompt-builder.ts** - Dynamic prompt generation for different analysis types
- **src/lib/analysis/ad-filter.ts** - Ad filtering logic based on region, impressions, date range
- **src/lib/analysis/types.ts** - Analysis-specific type definitions

## Implementation Plan

### Phase 1: Foundation (Database & Types)
Establish the database schema and TypeScript types that will support all three analysis types. This ensures data integrity and type safety throughout the implementation.

**Key deliverables:**
- New reports table in database with proper relations to competitors
- Extended type definitions for analysis requests and responses
- Repository layer for reports CRUD operations

### Phase 2: Core Implementation (Mastra Agent & Tools)
Build the AI analysis engine using Mastra agents and tools. Each analysis type gets its own tool with specialized prompts and data processing logic.

**Key deliverables:**
- Analysis agent with working memory and multi-step capabilities
- Three specialized tools (bulk, component, landing page)
- Dynamic prompt generation system
- API routes for triggering and retrieving analysis

### Phase 3: Integration (UI & UX)
Connect the analysis engine to the user interface, enabling users to configure, trigger, and view analysis reports seamlessly.

**Key deliverables:**
- Enhanced AdAnalysisPanel with analysis type selection and filtering
- Updated ReportPreviewCard with analysis-specific display
- Reports page integration with filtering and sorting
- Real-time status updates and progress indicators

## Step by Step Tasks

### 1. Database Schema Setup
- Add `reports` table to `src/lib/db/schema.ts` with columns: id, competitorId, competitorName, type, name, date, status, analysisType, filters, results (JSON), insights (JSON), metadata (JSON), createdAt, updatedAt
- Add proper indexes for competitorId, type, analysisType, date
- Add foreign key relation to competitors table with cascade delete
- Run `pnpm db:generate` to generate migration
- Run `pnpm db:push` to apply migration

### 2. Type Definitions
- Update `src/lib/dashboard/types.ts` with new ReportType values: 'Bulk Analysis', 'Component Analysis', 'Landing Page Analysis'
- Add `AnalysisType` enum: 'bulk-ads' | 'component-specific' | 'landing-page-full'
- Add `AdFilterOptions` interface with region, impressionsMin, impressionsMax, dateRangeStart, dateRangeEnd, activityLengthDays
- Add `ComponentAnalysisAspect` enum: 'hook' | 'cta' | 'problem-solution' | 'social-proof' | 'visual-elements' | 'messaging'
- Add `AnalysisRequest` interface with competitorId, analysisType, filters, aspects[], adIds[]
- Add `AnalysisReport` interface extending Report with results, insights[], filters, competitorName
- Create `src/lib/analysis/types.ts` with BulkAnalysisResult, ComponentAnalysisResult, LandingPageReportResult

### 3. Reports Repository
- Create `src/lib/db/repositories/reports.ts` with full CRUD operations
- Implement `getAll()`, `getById(id)`, `getByCompetitorId(competitorId)`, `getByType(type)`, `getByAnalysisType(analysisType)`
- Implement `create(data)`, `update(id, data)`, `remove(id)`
- Add proper error handling and logging

### 4. Ad Filtering Utility
- Create `src/lib/analysis/ad-filter.ts` with filtering logic
- Implement `filterAdsByRegion(ads, regionCodes)` - filter ads shown in specific regions
- Implement `filterAdsByImpressions(ads, min, max)` - filter by impression range
- Implement `filterAdsByDateRange(ads, start, end)` - filter by first/last seen dates
- Implement `filterAdsByActivityLength(ads, minDays)` - filter by how long ad has been active
- Implement `applyAdFilters(ads, filters)` - combine all filters

### 5. Dynamic Prompt Builder
- Create `src/lib/analysis/prompt-builder.ts` with prompt generation functions
- Implement `buildBulkAnalysisPrompt(ads, competitorName)` - generates prompt for analyzing multiple ads together, focusing on patterns, themes, and strategy evolution
- Implement `buildComponentAnalysisPrompt(ads, aspect, competitorName)` - generates focused prompt for specific aspect (hook, CTA, messaging, etc.)
- Implement `buildLandingPageAnalysisPrompt(landingPageData, adData, competitorName)` - generates prompt combining landing page and ad creative analysis
- Include instructions for structured output with insights[], recommendations[], patterns[], strengths[], weaknesses[]

### 6. Mastra Analysis Agent
- Create `src/mastra/agents/analysis-agent.ts` with new agent configuration
- Configure agent with OpenAI GPT-4o-mini model
- Add working memory schema for multi-step analysis context
- Set agent instructions for comprehensive competitor analysis
- Add tools: bulk-ad-analysis, component-analysis, landing-page-analysis-tool
- Export agent instance

### 7. Bulk Ad Analysis Tool
- Create `src/mastra/tools/bulk-ad-analysis.ts` as Mastra tool
- Input schema: ads[] (array of Ad objects), competitorName, filters
- Output schema: patterns[], themes[], strategyEvolution, recommendations[], keyInsights[]
- Tool execution: format ads data, call LLM with dynamic prompt, structure response
- Handle error cases and partial results

### 8. Component Analysis Tool
- Create `src/mastra/tools/component-analysis.ts` as Mastra tool
- Input schema: ads[] (array of Ad objects), aspect (ComponentAnalysisAspect), competitorName
- Output schema: aspectInsights[], bestExamples[], weaknesses[], recommendations[], metrics{}
- Tool execution: extract specific aspect data from ads, call LLM, structure insights
- Support for all aspects: hook, cta, problem-solution, social-proof, visual-elements, messaging

### 9. Landing Page Analysis Tool
- Create `src/mastra/tools/landing-page-analysis-tool.ts` as Mastra tool
- Input schema: landingPageAnalysis (LandingPageAnalysisResult), relatedAds[], competitorName
- Output schema: cohesionScore, gapAnalysis[], recommendations[], strengths[], weaknesses[]
- Tool execution: combine landing page and ad data, analyze message consistency, identify gaps
- Provide actionable recommendations for improving landing page-ad alignment

### 10. Analysis API Route
- Create `src/app/api/analyze-ads/route.ts` with POST and GET handlers
- POST handler: validate AnalysisRequest, fetch ads, apply filters, call appropriate Mastra tool, save report to database, return report ID and status
- GET handler: accept reportId query param, fetch report from database, return full report with results
- Add progress tracking for long-running analysis
- Implement proper error handling with detailed messages

### 11. Reports API Routes
- Create `src/app/api/reports/route.ts` for listing reports (GET)
- Implement filtering by competitorId, type, analysisType, date range
- Add pagination support (limit, offset)
- Add sorting (by date, name, type)
- Create `src/app/api/reports/[id]/route.ts` for single report retrieval (GET)

### 12. Update AdAnalysisPanel UI
- Update `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx` with new dialog structure
- Add analysis type selector: "Bulk Analysis", "Component Analysis", "Landing Page Analysis"
- Add conditional rendering based on selected analysis type
- For Bulk Analysis: add ad filters (region multi-select, impressions min/max, date range, activity length)
- For Component Analysis: add aspect selector (hook, CTA, problem-solution, etc.) and ad multi-select
- For Landing Page Analysis: show available landing page URLs from ads, allow selection
- Add "Generate Report" button that calls POST /api/analyze-ads
- Show progress indicator during analysis
- Display success message with link to view report

### 13. Update ReportPreviewCard
- Update `src/components/dashboard/competitor-detail/ReportPreviewCard.tsx` to handle new report types
- Add analysisType badge display
- Display competitorName in card header
- Show filters applied (if any) in metadata section
- Display top 3 insights from report results
- Update "View Full Report" link to navigate to reports page with report ID

### 14. Update Reports Page
- Update `src/app/dashboard/reports/page.tsx` to fetch reports from API
- Replace mockReports with API call to GET /api/reports
- Add filtering UI for analysis type and competitor
- Add search functionality by report name
- Implement sorting by date (newest first)
- Add loading states and error handling
- Support viewing report details in expanded view or modal

### 15. Update Report Columns
- Update `src/components/dashboard/reports/columns.tsx` to include new fields
- Add competitorName column
- Add analysisType column with appropriate badges
- Update type column to show new report types
- Add actions column with "View Details" and "Export" buttons
- Ensure proper sorting for all new columns

### 16. Register New Agent
- Update `src/mastra/index.ts` to register the new analysis-agent
- Add agent to agents object export
- Ensure agent is available to API routes

### 17. Integration Testing
- Test bulk analysis with different filter combinations
- Test component analysis for each aspect type
- Test landing page analysis with various ads
- Verify reports are saved correctly in database
- Verify reports display correctly in UI with all metadata
- Test error scenarios (no ads match filters, analysis fails, API errors)

### 18. Add Loading States
- Add loading skeleton to AdAnalysisPanel during analysis
- Add loading skeleton to ReportPreviewCard while fetching
- Add loading state to reports page while fetching reports
- Add progress indicators for long-running analysis (if possible)

### 19. Documentation
- Add inline comments to prompt-builder.ts explaining prompt strategies
- Document analysis agent capabilities in src/mastra/agents/analysis-agent.ts
- Add usage examples to each tool file
- Update README.md with new analysis capabilities section

### 20. Validation and Polish
- Add Zod validation schemas for all API request/response types
- Add comprehensive error messages for validation failures
- Test all API endpoints with invalid data
- Add success/error toast notifications in UI
- Verify database indexes are improving query performance

## Testing Strategy

### Unit Tests
- **Ad Filtering**: Test each filter function with edge cases (empty arrays, null values, extreme ranges)
- **Prompt Builder**: Verify prompts are generated correctly for each analysis type with sample data
- **Reports Repository**: Test all CRUD operations with mock database
- **API Route Validation**: Test Zod schemas with valid and invalid payloads

### Integration Tests
- **End-to-End Analysis Flow**: Trigger analysis from UI, verify API calls, check database storage, verify UI updates
- **Report Retrieval**: Fetch reports via API, verify filtering and sorting work correctly
- **Multi-User Scenarios**: Test with multiple competitors, verify data isolation

### Edge Cases
- **No ads match filters**: System should return error message "No ads match the selected filters"
- **Analysis tool fails**: Gracefully handle LLM errors, save partial results if possible
- **Empty landing page data**: Skip landing page analysis fields, focus on ad creative only
- **Very large result sets**: Test with 100+ ads for bulk analysis, verify performance
- **Concurrent analysis requests**: Ensure multiple users can run analysis simultaneously
- **Database connection failures**: Proper error handling and retry logic

## Acceptance Criteria
1. Users can select between three analysis types in AdAnalysisPanel
2. Bulk analysis supports filtering by region, impressions, date range, and activity length
3. Component analysis allows selection of specific aspects (hook, CTA, etc.)
4. Landing page analysis combines landing page data with related ads
5. All analysis results are saved as reports in the database with complete metadata
6. Reports display correctly in ReportPreviewCard with insights preview
7. Reports page fetches and displays all reports with filtering and sorting
8. Each report includes: competitor name, analysis type, creation date, filters applied, and detailed results
9. Analysis uses Mastra agent with dynamic prompts specific to each analysis type
10. Error handling provides clear feedback for all failure scenarios
11. Loading states indicate progress during analysis
12. Reports can be viewed, filtered, and sorted on the reports page

## Validation Commands
Execute these commands to validate the feature is complete:

```bash
# Validate TypeScript compilation
pnpm tsc --noEmit

# Generate and apply database migrations
pnpm db:generate
pnpm db:push

# Run the development server
pnpm dev

# Manual testing checklist:
# 1. Navigate to a competitor detail page
# 2. Open AdAnalysisPanel and select "Bulk Analysis"
# 3. Apply filters (region: "US", impressions: 1000-10000)
# 4. Click "Generate Report" and verify loading state
# 5. Verify report is created and displays in ReportPreviewCard
# 6. Navigate to /dashboard/reports
# 7. Verify new report appears with correct metadata
# 8. Repeat for "Component Analysis" (select "Hook" aspect)
# 9. Repeat for "Landing Page Analysis"
# 10. Test filtering and sorting on reports page
# 11. Verify error handling (try analysis with no ads)
```

## Notes

### Architecture Decisions
- **Reports Table vs Extending Ad Insights**: Created a separate reports table instead of extending ad_insights because reports are fundamentally different (aggregate analysis vs per-ad metrics)
- **Mastra Agent vs Direct LLM Calls**: Using Mastra agent provides working memory, tool orchestration, and consistent error handling
- **Three Separate Tools**: Each analysis type has its own tool for clarity, maintainability, and specialized prompt engineering

### Performance Considerations
- Bulk analysis should be limited to maximum 50 ads at a time to prevent timeout
- Consider implementing background job queue for long-running analysis (future enhancement)
- Cache reports for 24 hours to reduce redundant analysis
- Use database indexes on competitorId, type, analysisType for fast queries

### Future Enhancements
- **Scheduled Analysis**: Allow users to schedule recurring analysis (weekly, monthly)
- **Report Comparison**: Side-by-side comparison of multiple reports over time
- **Export Functionality**: Export reports as PDF or CSV
- **Custom Prompts**: Allow users to customize analysis prompts
- **AI Recommendations**: Proactive suggestions for which analysis type to run based on recent ad changes

### Dependencies
- All required packages are already installed (Mastra, Drizzle ORM, Zod, nanoid)
- Requires OPENAI_API_KEY environment variable
- No new package installations needed

### Database Migrations
- The new reports table will be created via Drizzle migration
- Existing ad_insights table remains unchanged for backward compatibility
- Foreign key constraint ensures reports are deleted when competitor is deleted

### Prompt Engineering Strategy
- **Bulk Analysis**: Focus on patterns, trends, strategy evolution, thematic consistency
- **Component Analysis**: Deep dive into specific element effectiveness, best practices, missed opportunities
- **Landing Page Analysis**: Message alignment, cohesion score, conversion optimization, gap analysis