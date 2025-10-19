# Bug: Analysis API calls Mastra tools directly instead of using the analysis agent

## Bug Description
The `/api/analyze-ads` endpoint directly calls Mastra tool execution methods (`bulkAdAnalysis.execute()`, `componentAnalysis.execute()`, `landingPageAnalysisTool.execute()`) instead of using the Mastra analysis agent through the existing `analysis-service.ts` functions. This causes analysis operations to fail because:

1. **Incorrect parameter structure**: Tools are invoked with `{ context: {...} }` wrapper which doesn't match the expected tool input schema
2. **Bypassed agent orchestration**: The agent layer is completely skipped, losing the benefits of agent instructions, working memory, and proper LLM integration
3. **Duplicate implementation**: The `analysis-service.ts` already implements the correct pattern using `agent.generate()` with structured output, but it's not being used
4. **Type safety issues**: The API route has `@ts-expect-error` comments indicating type mismatches in the tool execution calls

## Problem Statement
The analysis API route (src/app/api/analyze-ads/route.ts lines 86-183) directly invokes Mastra tools with incorrect parameter structure, bypassing the proper agent-based flow that is already implemented in `analysis-service.ts`. This architectural violation causes analysis failures and prevents proper agent orchestration.

## Solution Statement
Refactor the `/api/analyze-ads` route to use the three analysis functions from `analysis-service.ts`:
- `executeBulkAnalysis()` for bulk-ads analysis type
- `executeComponentAnalysis()` for component-specific analysis type
- `executeLandingPageAnalysis()` for landing-page-full analysis type

These functions properly use `agent.generate()` with structured output schemas, correct parameter passing, and comprehensive error handling. By using the service layer, we restore the proper architecture and fix all analysis failures.

## Steps to Reproduce
1. Start the development server with `pnpm dev`
2. Navigate to `/dashboard/competitors/[id]` for any competitor
3. Click "New Analysis" button in the Ad Analysis Control Panel
4. Select "Bulk Analysis" type
5. Select some ads and click "Start Analysis"
6. Observe that the analysis fails with tool execution errors
7. Repeat for "Component Analysis" and "Landing Page Analysis" types
8. All three analysis types will fail due to incorrect tool invocation

## Root Cause Analysis
The root cause is an architectural mistake where the API route was implemented to directly call Mastra tool `execute()` methods rather than using the service layer that properly integrates with the Mastra agent.

**Why this happened:**
- The Mastra tools in `src/mastra/tools/` export tool objects that have an `execute()` method
- The API route was written to call these methods directly: `await bulkAdAnalysis.execute({ context: {...} })`
- However, tools are meant to be called **by the agent**, not directly by application code
- The correct pattern (already implemented in `analysis-service.ts`) is:
  1. Get the agent instance
  2. Build a prompt with the analysis parameters
  3. Call `agent.generate()` with structured output schema
  4. The agent internally uses its tools and LLM to produce the structured result

**Technical issues with direct tool calls:**
- Tools expect parameters in their defined `inputSchema`, but direct calls wrap them in `{ context: {...} }`
- Tools use `generateObject()` from Vercel AI SDK directly, bypassing agent instructions
- No access to agent working memory or multi-step reasoning capabilities
- Type errors require `@ts-expect-error` suppressions

**Why the service layer works:**
- `analysis-service.ts` calls `mastra.getAgent('analysis_agent')` to get the agent instance
- Builds specialized prompts using `prompt-builder.ts` functions
- Calls `agent.generate(prompt, { structuredOutput: { schema } })` which properly invokes the agent
- The agent uses its tools, instructions, and LLM to generate structured output matching the schema
- Full type safety without any suppressions

## Relevant Files
Use these files to fix the bug:

### Files to Modify
- **src/app/api/analyze-ads/route.ts** (lines 86-183)
  - Currently calls tools directly with incorrect parameter structure
  - Need to replace direct tool calls with service layer function calls
  - Remove imports of tool modules (lines 14-16)
  - Add imports of service layer functions
  - Update the three analysis type branches to use service functions

### Files that Already Implement the Solution
- **src/lib/analysis/analysis-service.ts**
  - Contains the three functions we need to use: `executeBulkAnalysis`, `executeComponentAnalysis`, `executeLandingPageAnalysis`
  - Already implements proper agent integration with `agent.generate()`
  - Already uses structured output schemas from `types.ts`
  - Already has comprehensive error handling and logging
  - No changes needed - this is the correct implementation

- **src/lib/analysis/types.ts**
  - Defines Zod schemas and TypeScript types for all analysis results
  - Already imported and used by API route for type annotations
  - No changes needed

- **src/lib/analysis/prompt-builder.ts**
  - Contains prompt building functions used by service layer
  - Already properly integrated via `analysis-service.ts`
  - No changes needed

### Files Used by Frontend (No Changes Needed)
- **src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx**
  - Frontend component that calls the API
  - Sends POST request to `/api/analyze-ads` with `AnalysisRequest` body
  - No changes needed - API contract remains the same

- **src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx**
  - Form component for bulk analysis configuration
  - No changes needed - passes data to AdAnalysisPanel

- **src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx**
  - Form component for component analysis configuration
  - No changes needed - passes data to AdAnalysisPanel

- **src/components/dashboard/competitor-detail/LandingPageAnalysisForm.tsx**
  - Form component for landing page analysis configuration
  - No changes needed - passes data to AdAnalysisPanel

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update imports in the API route
- Remove the direct tool imports from lines 14-16 in `src/app/api/analyze-ads/route.ts`:
  - Remove: `import { bulkAdAnalysis } from "@/mastra/tools/bulk-ad-analysis";`
  - Remove: `import { componentAnalysis } from "@/mastra/tools/component-analysis";`
  - Remove: `import { landingPageAnalysisTool } from "@/mastra/tools/landing-page-analysis-tool";`
- Add the service layer function imports:
  - Add: `import { executeBulkAnalysis, executeComponentAnalysis, executeLandingPageAnalysis } from "@/lib/analysis/analysis-service";`
- Verify types import is still present for result type annotations

### Step 2: Replace bulk-ads analysis implementation
- Replace the bulk-ads branch (lines 86-108) with service layer call
- Remove the direct tool call with `{ context: {...} }` wrapper
- Remove the `@ts-expect-error` comment
- Call `executeBulkAnalysis(ads, competitorName)` which returns `Promise<BulkAnalysisResult>`
- Remove the success/error checking wrapper - service throws on error
- Update insights extraction to use `analysisResult.keyInsights`

### Step 3: Replace component-specific analysis implementation
- Replace the component-specific branch (lines 109-136) with service layer call
- Remove the direct tool call with `{ context: {...} }` wrapper
- Remove the `@ts-expect-error` comment
- Call `executeComponentAnalysis(ads, aspect, competitorName)` which returns `Promise<ComponentAnalysisResult>`
- Remove the success/error checking wrapper - service throws on error
- Update insights extraction to use `analysisResult.recommendations`

### Step 4: Replace landing-page-full analysis implementation
- Replace the landing-page-full branch (lines 137-180) with service layer call
- Keep the existing logic to fetch landing page insights from database (lines 148-162)
- Remove the direct tool call with `{ context: {...} }` wrapper
- Remove the `@ts-expect-error` comment
- Call `executeLandingPageAnalysis(landingPageInsights.landingPageAnalysis, adsWithLandingPage, competitorName)` which returns `Promise<LandingPageReportResult>`
- Remove the success/error checking wrapper - service throws on error
- Update insights extraction to use `analysisResult.recommendations`

### Step 5: Verify error handling remains consistent
- Check that the try-catch block (lines 216-228) properly catches errors from service functions
- Verify error logging captures service layer errors correctly
- Ensure all three analysis types throw errors consistently so outer catch handles them
- Confirm error response format matches existing pattern

### Step 6: Run TypeScript compilation
- Execute `pnpm tsc --noEmit` to verify no type errors
- All `@ts-expect-error` comments should be removed
- Verify proper type inference from service layer functions
- Check that BulkAnalysisResult, ComponentAnalysisResult, and LandingPageReportResult types are correctly used

### Step 7: Test all three analysis types manually
- Start the development server with `pnpm dev`
- Navigate to a competitor detail page with existing ads
- Test bulk analysis:
  - Select multiple ads
  - Configure filters
  - Start analysis
  - Verify report is created successfully
  - Check report results structure matches BulkAnalysisResult schema
- Test component analysis:
  - Select multiple ads
  - Choose an aspect (e.g., "hook")
  - Start analysis
  - Verify report is created successfully
  - Check report results structure matches ComponentAnalysisResult schema
- Test landing page analysis:
  - Select ads with landing page URLs
  - Choose a landing page URL
  - Start analysis
  - Verify report is created successfully
  - Check report results structure matches LandingPageReportResult schema

### Step 8: Verify reports display correctly
- Navigate to `/dashboard/reports` page
- Find the newly created reports from testing
- Click on each report to view details
- Verify all analysis data displays correctly:
  - Bulk analysis: patterns, themes, recommendations, key insights
  - Component analysis: aspect insights, best examples, weaknesses, recommendations
  - Landing page analysis: cohesion score, gap analysis, strengths, weaknesses, recommendations
- Check that linked ads are displayed correctly in report detail pages

### Step 9: Run validation commands
- Execute all validation commands listed below
- Ensure all commands complete without errors
- Verify the bug is fixed with zero regressions

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm tsc --noEmit` - Run TypeScript compiler to verify no type errors (all @ts-expect-error comments should be removed)
- `pnpm lint` - Run ESLint to verify code quality and no linting errors
- `pnpm build` - Build the application to verify production build succeeds
- Manual test: Start dev server and test all three analysis types as described in Step 7
- Manual test: Verify all reports display correctly as described in Step 8

## Notes

### Why this fix is minimal and surgical
- We're only changing the API route file (`src/app/api/analyze-ads/route.ts`)
- No changes to service layer, prompt builder, types, or frontend components
- Simply replacing direct tool calls with proper service layer calls
- The service layer already exists and implements the correct pattern

### Architecture benefits after fix
- Proper separation of concerns: API route → Service layer → Agent → Tools
- Agent orchestration with instructions and working memory
- Type safety without suppressions
- Consistent error handling
- Better logging and debugging
- Future-proof for agent enhancements

### API contract remains unchanged
- Request body format unchanged (AnalysisRequest type)
- Response format unchanged (report object with results)
- Frontend components work without modifications
- Database schema unchanged

### No new dependencies required
- All necessary functions already exist in `analysis-service.ts`
- No npm packages to install
- No configuration changes needed

### Testing strategy
Since the project has no test framework configured:
- Manual testing is the primary validation method
- Test all three analysis types with real competitor data
- Verify report creation and display
- Check error scenarios (no ads, invalid filters, missing landing page)
- Validate TypeScript compilation and ESLint pass

### Future improvements (out of scope for this bug fix)
- Add automated tests for analysis API routes
- Add integration tests for service layer functions
- Add unit tests for prompt builder functions
- Consider adding API request/response validation middleware
