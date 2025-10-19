# Bug: Invalid Working Memory Schema for Mastra Analysis Agent

## Bug Description
The Mastra analysis agent fails during stream creation with an OpenAI API error: `Invalid schema for function 'updateWorkingMemory': In context=('properties', 'memory', 'properties', 'adsToAnalyze'), array schema missing items.`

The error occurs when the agent attempts to use the `updateWorkingMemory` tool during bulk ad analysis. The agent's working memory schema uses `z.any()` for array items, which doesn't generate a valid JSON schema that OpenAI's API can accept.

**Error Stack:**
```
Error creating stream [Error [AI_APICallError]: Invalid schema for function 'updateWorkingMemory':
In context=('properties', 'memory', 'properties', 'adsToAnalyze'), array schema missing items.]
```

**Expected Behavior:** The agent should successfully initialize and use working memory with properly defined schemas for all fields.

**Actual Behavior:** The agent fails to create a stream because OpenAI rejects the invalid schema for the `updateWorkingMemory` tool.

## Problem Statement
The `AnalysisAgentState` schema in `src/mastra/agents/analysis-agent.ts` uses `z.any()` for multiple fields that need to be serialized to OpenAI's API:

- `adsToAnalyze: z.array(z.any())` - Array with undefined items schema
- `filters: z.any()` - Unstructured filter object
- `landingPageData: z.any()` - Unstructured landing page data
- `analysisResult: z.any()` - Unstructured result object

When Mastra converts this Zod schema to OpenAI's JSON Schema format for tool calling, `z.any()` doesn't produce a valid `items` property for arrays, causing the API to reject the schema.

## Solution Statement
Replace all instances of `z.any()` in the `AnalysisAgentState` schema with properly typed Zod schemas that generate valid OpenAI-compatible JSON schemas. Following the pattern used in the canvas agent, use:

1. `z.object({}).passthrough()` for flexible objects that accept any properties
2. `z.array(z.object({}).passthrough())` for arrays of flexible objects
3. Define explicit schemas where the structure is known and stable

This ensures that when Mastra serializes the schema to OpenAI's JSON Schema format, all fields have valid `type` and `items` definitions.

## Steps to Reproduce
1. Start the development server: `pnpm dev`
2. Navigate to a competitor detail page in the dashboard
3. Trigger a bulk ad analysis with filters applied
4. Observe the error in the console logs when the agent attempts to create a stream
5. Error appears: `Invalid schema for function 'updateWorkingMemory': In context=('properties', 'memory', 'properties', 'adsToAnalyze'), array schema missing items.`

## Root Cause Analysis
The root cause is the use of `z.any()` in the Zod schema definition for the working memory state. When Mastra converts Zod schemas to OpenAI's JSON Schema format for tool definitions:

1. **Zod Schema Definition:** `adsToAnalyze: z.array(z.any())`
2. **JSON Schema Conversion:** Mastra attempts to convert this to OpenAI-compatible JSON Schema
3. **Invalid Output:** `z.any()` doesn't generate a proper `items` property for the array
4. **API Rejection:** OpenAI validates the schema and rejects it with error code `invalid_function_parameters`

**Why `z.any()` Fails:**
- `z.any()` is a Zod-specific type that means "accept anything"
- JSON Schema doesn't have an equivalent "any" type
- OpenAI requires arrays to have explicit `items` schemas
- Without a valid `items` definition, the schema is malformed

**Why `z.object({}).passthrough()` Works:**
- Generates valid JSON Schema: `{ type: "object", additionalProperties: true }`
- OpenAI accepts this as a flexible object type
- Maintains type safety at runtime while allowing any properties
- Successfully serializes to OpenAI's expected format

**Evidence from Codebase:**
The canvas agent in `src/mastra/agents/index.ts:14-19` uses this pattern successfully:
```typescript
items: z.array(
  z.object({ id: z.string().optional() })
    .passthrough()
).default([]),
```

## Relevant Files
Use these files to fix the bug:

### Files to Modify
- **`src/mastra/agents/analysis-agent.ts`** (lines 15-27)
  - Contains the `AnalysisAgentState` schema with invalid `z.any()` usage
  - This is the primary file causing the error
  - Need to replace `z.any()` with proper schemas for: `adsToAnalyze`, `filters`, `landingPageData`, `analysisResult`

### Reference Files
- **`src/mastra/agents/index.ts`** (lines 11-32)
  - Contains the `AgentState` schema for canvas agent as a reference pattern
  - Shows correct usage of `z.object({}).passthrough()` for flexible objects
  - Demonstrates how to avoid `z.any()` while maintaining flexibility

- **`ai_docs/mastra/working-memory-w-schema.md`**
  - Official Mastra documentation on working memory with schemas
  - Contains example schemas that work with OpenAI API
  - Reference for proper schema design patterns

- **`src/lib/analysis/analysis-service.ts`**
  - Contains the functions that call the analysis agent
  - Helps understand how the agent is invoked
  - No changes needed, but useful for validation testing

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update AnalysisAgentState Schema Definition
- Replace `adsToAnalyze: z.array(z.any()).default([])` with `z.array(z.object({}).passthrough()).default([])`
- Replace `filters: z.any().optional()` with `z.object({}).passthrough().optional()`
- Replace `landingPageData: z.any().optional()` with `z.object({}).passthrough().optional()`
- Replace `analysisResult: z.any().optional()` with `z.object({}).passthrough().optional()`
- Keep all other fields unchanged (they use proper Zod types already)
- Verify the schema follows OpenAI-compatible JSON Schema patterns

### Step 2: Verify Schema Generates Valid JSON Schema
- Check that arrays have proper `items` definitions
- Ensure all objects use `z.object({}).passthrough()` for flexible structures
- Confirm no remaining `z.any()` usage in the schema
- Validate the schema can be serialized to OpenAI's JSON Schema format

### Step 3: Test Agent Initialization
- Verify the analysis agent can be successfully retrieved: `mastra.getAgent('analysis_agent')`
- Confirm no schema validation errors during agent initialization
- Check that Mastra can serialize the working memory schema without errors

### Step 4: Integration Testing
- Test bulk ad analysis workflow end-to-end
- Verify the agent successfully creates a stream without schema errors
- Confirm working memory updates work correctly with the new schema
- Test with actual ad data to ensure the flexible schema accepts real-world data

### Step 5: Validation and Regression Testing
- Run all validation commands to ensure zero regressions
- Test all three analysis types: bulk-ads, component-specific, landing-page-full
- Verify error logs no longer show schema validation errors
- Confirm analysis results are generated successfully

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm tsc --noEmit` - Validate TypeScript types compile without errors
- `pnpm build` - Build the application to ensure no build-time errors
- `pnpm dev` - Start the development server and verify no startup errors
- **Manual Test:** Navigate to `/dashboard/competitors/[id]` and trigger a bulk ad analysis
- **Manual Test:** Verify in console logs that no "Invalid schema for function 'updateWorkingMemory'" errors appear
- **Manual Test:** Verify in console logs that "[INFO] Bulk analysis completed successfully" appears
- **Manual Test:** Confirm the analysis report is created and visible in the reports table
- **Manual Test:** Test component analysis to ensure it also works without schema errors
- **Manual Test:** Check that working memory updates are reflected in subsequent agent calls

## Notes
- **Pattern to Follow:** Use `z.object({}).passthrough()` instead of `z.any()` for flexible objects/arrays
- **Why This Works:** `.passthrough()` tells Zod to accept any additional properties beyond defined ones, which generates valid JSON Schema: `{ type: "object", additionalProperties: true }`
- **No Data Loss:** The new schema is more permissive than restrictive - it accepts all data the old schema would have accepted
- **Future-Proofing:** If specific structure becomes known for these fields, we can add explicit properties to the schema while keeping `.passthrough()` for backwards compatibility
- **Mastra Best Practice:** According to Mastra docs, always define explicit schemas for working memory to ensure OpenAI API compatibility
- **No Breaking Changes:** This fix only changes internal schema representation; the API contract and data handling remain identical
