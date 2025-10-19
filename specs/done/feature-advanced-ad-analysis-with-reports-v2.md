# Feature: Advanced Ad Analysis with Multi-Type Reports (v2 - Simplified)

## Metadata
prompt: `Update the AdAnalysisPanel component to let the user choose the type of analysis with Mastra agent backend`

## Feature Description
This feature transforms the existing AdAnalysisPanel into a comprehensive AI-powered analysis system using a **simple Mastra agent** (no tools) with **structured output**. Users can generate three distinct types of ad analysis reports:

1. **Bulk Analysis**: Aggregate analysis of multiple ads with customizable filters (region, activity duration, impression counts)
2. **Component Analysis**: Deep dive into specific aspects from AdAnalysisCard (hook analysis, CTA analysis, messaging analysis, etc.)
3. **Landing Page Analysis**: Complete analysis based on LandingPageAnalysisCard data (value proposition, promotions, social proof, etc.)

The system uses a single Mastra agent that receives comprehensive prompts and returns structured output via Zod schemas. Reports are stored in the database and displayed throughout the application.

## User Story
As a marketing analyst tracking competitor advertisements
I want to generate different types of AI-powered analysis reports on competitor ads
So that I can gain strategic insights from bulk ad patterns, specific creative elements, or landing page strategies

## Problem Statement
Currently, the AdAnalysisPanel only triggers basic analysis tasks without generating comprehensive, reusable reports. The UI hasn't been updated to support the new analysis types that were added to the database schema.

## Solution Statement
Implement a multi-type analysis system with:
1. **Enhanced UI**: Updated AdAnalysisPanel with three analysis types and appropriate filtering
2. **Simple Mastra Agent**: One agent that receives prompts and returns structured output (no tools needed)
3. **Analysis Service Layer**: Functions that build prompts and call the agent with structured output
4. **Database Layer**: Reports table already exists with proper schema
5. **Report Display**: Enhanced ReportPreviewCard and reports page

## Relevant Files

### Files to Modify

- **src/mastra/index.ts** - Register the new analysisAgent
- **src/app/dashboard/reports/page.tsx** - Fetch reports from API instead of mock data
- **src/components/dashboard/reports/columns.tsx** - Add competitorName and analysisType columns

### New Files

#### Core Analysis Infrastructure
- **src/mastra/agents/analysis-agent.ts** - Simple Mastra agent for ad analysis (no tools)
- **src/lib/analysis/types.ts** - Zod schemas for structured analysis results
- **src/lib/analysis/analysis-service.ts** - Analysis execution functions that call the agent
- **src/lib/analysis/prompt-builder.ts** - Dynamic prompt generation for each analysis type
- **src/lib/analysis/ad-filter.ts** - Ad filtering logic based on user criteria
- **src/lib/db/repositories/reports.ts** - CRUD operations for reports table

#### API Routes
- **src/app/api/analyze-ads/route.ts** - Main API endpoint for triggering and retrieving analysis
- **src/app/api/reports/route.ts** - API endpoint for fetching all reports with filtering
- **src/app/api/reports/[id]/route.ts** - API endpoint for fetching single report

## Implementation Plan

### Phase 1: Backend Foundation
Set up the Mastra agent, analysis service, and database repositories.

### Phase 2: API Routes
Create API endpoints for triggering analysis and fetching reports.

### Phase 3: Frontend (Covered in Chore Plan)
UI implementation is covered in the separate chore plan: `chore-implement-ad-analysis-panel-ui.md`

## Step by Step Tasks

### 1. Reports Repository
- Create `src/lib/db/repositories/reports.ts`
- Import db, reports schema, nanoid, logger
- Implement `getAll(options?)` with filtering by competitorId, type, analysisType, date range
- Implement `getById(id)` to fetch single report
- Implement `getByCompetitorId(competitorId)` to fetch all competitor reports
- Implement `create(data: NewReport)` to insert new report
- Implement `update(id, data)` to update existing report
- Implement `remove(id)` to delete report
- Add proper error handling and logging to all functions
- Export all functions

### 2. Ad Filter Utility
- Create `src/lib/analysis/ad-filter.ts`
- Import Ad type from dashboard/types
- Import AdFilterOptions from dashboard/types
- Implement `filterAdsByRegion(ads: Ad[], regionCodes: string[])`:
  - Filter ads where ad.regions includes any of the regionCodes
  - Return filtered ads array
- Implement `filterAdsByImpressions(ads: Ad[], min?: number, max?: number)`:
  - Filter ads where impressionsLowerBound >= min and impressionsUpperBound <= max
  - Handle cases where impression bounds are undefined
  - Return filtered ads array
- Implement `filterAdsByDateRange(ads: Ad[], start?: string, end?: string)`:
  - Filter ads by firstSeenDate and lastSeenDate within range
  - Parse ISO date strings for comparison
  - Return filtered ads array
- Implement `filterAdsByActivityLength(ads: Ad[], minDays?: number)`:
  - Calculate activity length: days between firstSeenDate and lastSeenDate
  - Filter ads with activity length >= minDays
  - Return filtered ads array
- Implement `applyAdFilters(ads: Ad[], filters: AdFilterOptions)`:
  - Apply all filters sequentially
  - Return final filtered ads array
- Export all functions

### 3. Analysis Result Schemas
- Create `src/lib/analysis/types.ts`
- Import z from 'zod'
- Define `BulkAnalysisResultSchema`:
  - patterns: z.array(z.object({ title: z.string(), description: z.string(), frequency: z.string() }))
  - themes: z.array(z.string())
  - strategyEvolution: z.string()
  - recommendations: z.array(z.string())
  - keyInsights: z.array(z.string())
  - summary: z.string()
- Define `ComponentAnalysisResultSchema`:
  - aspect: z.string()
  - aspectInsights: z.array(z.string())
  - bestExamples: z.array(z.object({ adId: z.string(), reason: z.string() }))
  - weaknesses: z.array(z.string())
  - recommendations: z.array(z.string())
  - effectivenessScore: z.number().min(1).max(10)
- Define `LandingPageAnalysisResultSchema`:
  - cohesionScore: z.number().min(1).max(10)
  - gapAnalysis: z.array(z.object({ gap: z.string(), impact: z.string(), suggestion: z.string() }))
  - recommendations: z.array(z.string())
  - strengths: z.array(z.string())
  - weaknesses: z.array(z.string())
  - alignmentIssues: z.array(z.string())
- Export type inferences: BulkAnalysisResult, ComponentAnalysisResult, LandingPageAnalysisResult
- Export all schemas

### 4. Prompt Builder
- Create `src/lib/analysis/prompt-builder.ts`
- Import types: Ad, ComponentAnalysisAspect, LandingPageAnalysisResult
- Implement `buildBulkAnalysisPrompt(ads: Ad[], competitorName: string)`:
  - Create system message explaining the bulk analysis task
  - Format all ads as JSON string with key fields: title, description, platform, hooks, CTAs, visual elements
  - Build user message with competitor name and formatted ads data
  - Return array of messages: [{ role: 'system', content }, { role: 'user', content }]
  - Focus prompt on: patterns across ads, thematic consistency, strategy evolution, competitive positioning
- Implement `buildComponentAnalysisPrompt(ads: Ad[], aspect: ComponentAnalysisAspect, competitorName: string)`:
  - Create system message for focused aspect analysis
  - Extract aspect-specific data from ads (e.g., for 'hook' aspect, extract hook_type, hook_score, hook_analysis from aiAnalysis)
  - Format ads with highlighted aspect data
  - Build user message requesting deep dive into specific aspect
  - Return messages array
  - Focus prompt on: effectiveness of aspect, best examples, weaknesses, actionable recommendations
- Implement `buildLandingPageAnalysisPrompt(landingPageData: LandingPageAnalysisResult, relatedAds: Ad[], competitorName: string)`:
  - Create system message for cohesion analysis
  - Format landing page data (value prop, promotions, CTAs, social proof)
  - Format related ads with their messaging
  - Build user message requesting alignment analysis
  - Return messages array
  - Focus prompt on: message consistency, conversion optimization, gap identification, cohesion scoring
- Add detailed inline comments explaining prompt strategies
- Export all functions

### 5. Mastra Analysis Agent
- Create `src/mastra/agents/analysis-agent.ts`
- Import Agent from '@mastra/core/agent'
- Import Memory from '@mastra/memory'
- Import openai from '@ai-sdk/openai'
- Import z from 'zod'
- Create optional working memory schema (can add later if needed for multi-step analysis):
  ```typescript
  const AnalysisContextSchema = z.object({
    competitorName: z.string().optional(),
    analysisType: z.string().optional(),
    adsCount: z.number().optional(),
  });
  ```
- Create analysisAgent with Agent constructor:
  - name: 'analysisAgent'
  - instructions: Comprehensive instructions for competitive ad analysis focusing on actionable insights, pattern recognition, and strategic recommendations
  - model: openai('gpt-4o') // Use GPT-4o for high-quality analysis
  - memory: Optional - can add Memory instance with workingMemory schema later
- Add detailed instructions covering:
  - Analyze competitor advertising strategies comprehensively
  - Identify patterns, themes, and evolutionary trends
  - Provide actionable, specific recommendations
  - Focus on what works and what doesn't
  - Be objective and evidence-based
  - Structure output according to provided schema
- Export analysisAgent instance

### 6. Analysis Service
- Create `src/lib/analysis/analysis-service.ts`
- Import mastra from '@/mastra'
- Import analysis result schemas from './types'
- Import prompt builders from './prompt-builder'
- Import types: Ad, ComponentAnalysisAspect, LandingPageAnalysisResult
- Implement `executeBulkAnalysis(ads: Ad[], competitorName: string)`:
  - Get agent: `const agent = mastra.getAgent('analysisAgent')`
  - Build messages using buildBulkAnalysisPrompt
  - Call agent.generate with structuredOutput:
    ```typescript
    const response = await agent.generate(messages, {
      structuredOutput: {
        schema: BulkAnalysisResultSchema
      },
      maxSteps: 1
    });
    ```
  - Extract result: `const result = response.object`
  - Add error handling for parsing failures
  - Return BulkAnalysisResult
- Implement `executeComponentAnalysis(ads: Ad[], aspect: ComponentAnalysisAspect, competitorName: string)`:
  - Similar structure to bulk analysis
  - Use ComponentAnalysisResultSchema for structured output
  - Return ComponentAnalysisResult
- Implement `executeLandingPageAnalysis(landingPageData: LandingPageAnalysisResult, relatedAds: Ad[], competitorName: string)`:
  - Similar structure to bulk analysis
  - Use LandingPageAnalysisResultSchema for structured output
  - Return LandingPageAnalysisResult
- Add comprehensive error handling and logging
- Export all functions

### 7. Register Analysis Agent
- Open `src/mastra/index.ts`
- Import analysisAgent from './agents/analysis-agent'
- Add analysisAgent to Mastra constructor:
  ```typescript
  export const mastra = new Mastra({
    agents: {
      canvasAgent,
      analysisAgent
    },
  });
  ```
- Ensure agent is exported and available

### 8. Analysis API Route
- Create `src/app/api/analyze-ads/route.ts`
- Import NextRequest, NextResponse
- Import z from 'zod'
- Import AnalysisRequest from '@/lib/dashboard/types'
- Import analysis service functions
- Import reports repository
- Import ad-filter utility
- Import ads repository to fetch ads
- Import handleApiError, logger
- Create AnalysisRequestSchema for validation:
  ```typescript
  const AnalysisRequestSchema = z.object({
    competitorId: z.string(),
    competitorName: z.string(),
    analysisType: z.enum(['bulk-ads', 'component-specific', 'landing-page-full']),
    filters: z.object({...}).optional(),
    aspects: z.array(z.string()).optional(),
    adIds: z.array(z.string()).optional(),
    landingPageUrl: z.string().optional(),
  });
  ```
- Implement POST handler:
  - Parse and validate request body with AnalysisRequestSchema
  - Fetch ads from database using competitorId
  - Apply filters if analysisType === 'bulk-ads'
  - Filter to specific adIds if analysisType === 'component-specific'
  - Fetch landing page analysis if analysisType === 'landing-page-full'
  - Call appropriate analysis service function based on analysisType
  - Generate report name (e.g., "Bulk Analysis - CompetitorName - 2024-01-15")
  - Save report to database using reports.create():
    - id: nanoid()
    - competitorId, competitorName
    - type: map analysisType to ReportType
    - name: generated name
    - date: new Date().toISOString()
    - status: 'Published'
    - analysisType
    - filters: applied filters (if any)
    - results: analysis result object
    - insights: extract key insights from results
  - Return report ID and success status
  - Handle errors and return appropriate error responses
- Implement GET handler:
  - Get reportId from query params
  - Fetch report using reports.getById(reportId)
  - Return report data
  - Handle 404 if not found
- Export POST and GET functions

### 9. Reports List API Route
- Create `src/app/api/reports/route.ts`
- Import NextRequest, NextResponse
- Import reports repository
- Import handleApiError, logger
- Implement GET handler:
  - Get query params: competitorId, type, analysisType, limit, offset
  - Build filter options object
  - Fetch reports using reports.getAll(filterOptions)
  - Return reports array with totalCount
  - Support pagination
  - Handle errors
- Export GET function

### 10. Single Report API Route
- Create `src/app/api/reports/[id]/route.ts`
- Import NextRequest, NextResponse
- Import reports repository
- Import handleApiError, logger
- Implement GET handler:
  - Extract id from params
  - Fetch report using reports.getById(id)
  - Return 404 if not found
  - Return full report with results
  - Handle errors
- Export GET function

### 11. Update Reports Page
- Open `src/app/dashboard/reports/page.tsx`
- Replace mockReports with API fetch
- Add 'use client' directive
- Add useState for reports, loading, error
- Add useEffect to fetch reports on mount:
  ```typescript
  useEffect(() => {
    async function fetchReports() {
      const res = await fetch('/api/reports');
      const data = await res.json();
      setReports(data.reports);
    }
    fetchReports();
  }, []);
  ```
- Add loading skeleton
- Add error message display
- Pass real reports data to ReportsTable

### 12. Update Report Columns
- Open `src/components/dashboard/reports/columns.tsx`
- Add competitorName column after name column
- Add analysisType column with badge display
- Update type badges to include new types (Bulk Analysis, Component Analysis, Landing Page Analysis)
- Ensure proper sorting works for all columns

### 13. Update ReportPreviewCard
- Open `src/components/dashboard/competitor-detail/ReportPreviewCard.tsx`
- Add support for displaying insights from report.insights array
- Add analysisType badge display
- Update getTypeColor to handle new report types
- Ensure competitorName is displayed if present

### 14. Generate Database Migration
- Run `pnpm db:generate` to generate migration for reports table
- Run `pnpm db:push` to apply migration
- Verify migration was successful

### 15. Integration Testing
- Start dev server: `pnpm dev`
- Test analysis agent in isolation:
  - Create test script that calls agent.generate() with sample data
  - Verify structured output is returned
  - Verify Zod schema validation works
- Test bulk analysis:
  - Prepare sample ads data
  - Call executeBulkAnalysis function
  - Verify patterns, themes, recommendations are returned
- Test component analysis for each aspect
- Test landing page analysis with sample data
- Test API routes with Postman or curl
- Verify reports are saved correctly in database
- Verify reports display correctly in UI

### 16. Error Handling and Validation
- Add try-catch blocks in all API routes
- Add Zod validation for all request bodies
- Add proper error messages for validation failures
- Test error scenarios:
  - No ads found for competitor
  - No ads match filters
  - Agent fails to generate output
  - Database errors
  - Invalid request data

### 17. Documentation
- Add inline comments to prompt-builder.ts explaining strategies
- Document analysis agent in analysis-agent.ts
- Add usage examples to analysis-service.ts
- Update README.md with new analysis capabilities
- Document API endpoints in comments

### 18. Validation
- Run TypeScript compilation: `pnpm tsc --noEmit`
- Fix any type errors
- Run linter: `pnpm lint`
- Fix any linting errors
- Test all analysis types end-to-end
- Verify database queries are performant

## Testing Strategy

### Unit Tests
- Test ad filtering functions with various filter combinations
- Test prompt builders return correct message format
- Test analysis result schema validation with valid and invalid data

### Integration Tests
- Test complete analysis flow: API request → agent call → database save → UI display
- Test each analysis type (bulk, component, landing page)
- Test report retrieval and display

### Edge Cases
- No ads match filters → return error message
- Agent fails to return structured output → handle gracefully
- Empty landing page data → skip landing page fields
- Very large ad sets (100+) → verify performance
- Concurrent analysis requests → ensure no race conditions

## Acceptance Criteria
1. ✅ Database schema has reports table (already done)
2. ✅ Types are defined: AnalysisType, ComponentAnalysisAspect, AdFilterOptions (already done)
3. Simple Mastra agent exists without tools
4. Agent uses structured output with Zod schemas
5. Three analysis service functions work correctly
6. API route POST /api/analyze-ads creates reports
7. API route GET /api/reports returns filtered reports
8. Reports display correctly in reports page
9. All error scenarios are handled gracefully
10. TypeScript compilation passes with zero errors

## Validation Commands

```bash
# Generate and apply database migrations
pnpm db:generate
pnpm db:push

# TypeScript validation
pnpm tsc --noEmit

# Linting
pnpm lint

# Start development server
pnpm dev

# Manual testing checklist:
# 1. Navigate to /dashboard/reports
# 2. Verify page loads without errors
# 3. Test POST /api/analyze-ads with sample data (use Postman)
# 4. Verify report is created in database
# 5. Refresh reports page and verify new report appears
# 6. Test filtering and sorting on reports page
# 7. Test error handling (invalid data, no ads, etc.)
```

## Notes

### Mastra Agent Architecture
- **No Tools Needed**: Agent receives comprehensive prompts with all data embedded
- **Structured Output**: Using `agent.generate()` with `structuredOutput: { schema }` for type-safe results
- **Simple and Maintainable**: Easier to debug and modify than complex tool orchestration
- **Working Memory**: Optional - can add later if needed for maintaining context across multi-step analysis

### Prompt Engineering
- **Bulk Analysis**: Include all ad data as formatted JSON, focus on cross-ad patterns
- **Component Analysis**: Extract and highlight specific aspect data (hooks, CTAs, etc.)
- **Landing Page Analysis**: Combine landing page structure with ad messaging for cohesion analysis
- **Structured Instructions**: Prompts explicitly request output matching Zod schema structure

### Performance Considerations
- Limit bulk analysis to 50 ads maximum to prevent timeouts
- Use GPT-4o (not mini) for quality analysis worth the cost
- Cache analysis results for 24 hours if same request made again
- Database indexes on competitorId, type, analysisType for fast queries

### Future Enhancements
- Add working memory to agent for multi-step analysis refinement
- Implement background job queue for long-running analysis
- Add report comparison feature (side-by-side)
- Add export functionality (PDF, CSV)
- Allow custom prompts or analysis parameters
- Scheduled recurring analysis (weekly/monthly)

### Dependencies
- All packages already installed (Mastra, Drizzle ORM, Zod, nanoid)
- Requires OPENAI_API_KEY environment variable
- No new package installations needed