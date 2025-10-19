# Bug: TypeScript ESLint Build Errors and Next.js Image Warnings

## Bug Description
The production build fails with TypeScript ESLint errors and Next.js image optimization warnings. The build process (`pnpm build`) exits with code 1, preventing deployment. There are 9 TypeScript errors related to `any` type usage and 1 unused variable error, plus 5 warnings about using native `<img>` tags instead of Next.js `<Image />` component.

**Errors:**
- 8 occurrences of `@typescript-eslint/no-explicit-any` errors in `src/lib/dashboard/types.ts` and `src/lib/db/repositories/reports.ts`
- 1 occurrence of `@typescript-eslint/no-unused-vars` error in `src/mastra/tools/bulk-ad-analysis.ts`

**Warnings:**
- 5 occurrences of `@next/next/no-img-element` warnings in component files (AdCard.tsx, ComponentAnalysisForm.tsx, LandingPageAnalysisForm.tsx, avatar.tsx)

## Problem Statement
The codebase has TypeScript ESLint violations that prevent production builds from succeeding:
1. Multiple uses of `any` type violate the `@typescript-eslint/no-explicit-any` rule
2. An unused variable `filters` in the bulk-ad-analysis tool violates the `@typescript-eslint/no-unused-vars` rule
3. Native `<img>` tags instead of Next.js `<Image />` component affect performance (warnings, but counted as build failures)

## Solution Statement
Replace all `any` types with proper TypeScript types, remove the unused `filters` variable, and keep `<img>` tags with ESLint disable comments (since these components require dynamic image sources that Next.js Image component may not handle well, especially for external URLs and data URIs). The solution prioritizes:
1. Type safety: Define explicit types for all data structures
2. Code cleanliness: Remove unused variables
3. Pragmatic image handling: Suppress image warnings where `<img>` is necessary for external/dynamic content

## Steps to Reproduce
1. Navigate to project root: `cd /Users/samy/Documents/GitHub/dominad`
2. Run production build: `pnpm build`
3. Observe build failure with exit code 1
4. Review error output showing TypeScript ESLint violations

## Root Cause Analysis

### TypeScript `any` Type Errors
**Location: src/lib/dashboard/types.ts (lines 90, 92, 102)**
- Line 90: `results?: any;` - JSON analysis results without structure
- Line 92: `metadata?: any;` - Additional metadata without structure
- Line 102: `results: any;` - Required analysis results without structure

**Root Cause:** The Report interfaces use `any` type for flexible JSON storage, but this violates strict TypeScript rules. The `results` field contains analysis output from AI tools (video analysis, landing page analysis, bulk analysis) which have defined structures in the codebase.

**Location: src/lib/db/repositories/reports.ts (lines 40, 48, 52, 55, 256)**
- Lines 40, 48, 52, 55, 256: Type assertions `as any` on Drizzle query chains

**Root Cause:** Drizzle ORM's query builder has complex type inference, and when methods are chained conditionally (`.where()`, `.orderBy()`, `.limit()`, `.offset()`), TypeScript loses track of the return type. The developer used `as any` to bypass this limitation.

### Unused Variable Error
**Location: src/mastra/tools/bulk-ad-analysis.ts (line 56)**
```typescript
const { ads, competitorName, filters } = context;
```

**Root Cause:** The `filters` parameter is destructured from context but never used in the function. It was likely intended for filtering logic but was not implemented or was removed during refactoring.

### Image Component Warnings
**Locations:** AdCard.tsx, ComponentAnalysisForm.tsx, LandingPageAnalysisForm.tsx, avatar.tsx

**Root Cause:** These components use native `<img>` tags for rendering external images (YouTube thumbnails, ad previews, user avatars). Next.js recommends using the `<Image />` component for automatic optimization, but this requires configuration for external domains and may not work with data URIs (base64-encoded images from Apify API).

## Relevant Files

### Files to Fix

- **src/lib/dashboard/types.ts** (lines 90, 92, 102)
  - Define proper types for `results` and `metadata` fields in Report interfaces
  - Replace `any` with structured types based on existing analysis result types (VideoAnalysisResult, LandingPageAnalysisResult, etc.)

- **src/lib/db/repositories/reports.ts** (lines 40, 48, 52, 55, 256)
  - Replace `as any` type assertions with proper Drizzle ORM types
  - Use Drizzle's type utilities or intermediate variables to maintain type safety

- **src/mastra/tools/bulk-ad-analysis.ts** (line 56)
  - Remove the unused `filters` variable from destructuring
  - Keep only `ads` and `competitorName` in the destructure

- **src/components/dashboard/competitor-detail/AdCard.tsx** (lines 83, 99)
  - Add ESLint disable comments for Next.js image rule (dynamic external images)

- **src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx** (line 215)
  - Add ESLint disable comments for Next.js image rule (dynamic external images)

- **src/components/dashboard/competitor-detail/LandingPageAnalysisForm.tsx** (line 186)
  - Add ESLint disable comments for Next.js image rule (dynamic external images)

- **src/components/ui/avatar.tsx** (line 27)
  - Add ESLint disable comments for Next.js image rule (avatars are typically external/dynamic)

## Step by Step Tasks

### Step 1: Fix TypeScript types in types.ts
- Define explicit types for analysis results to replace `any` types
- Create union types for `results` and `metadata` fields based on analysis types
- Update Report interface (line 90, 92) and AnalysisReport interface (line 102)

### Step 2: Fix Drizzle ORM type assertions in reports.ts
- Replace `as any` type assertions with proper type handling
- Use intermediate typed variables for query chains
- Leverage Drizzle's generic types for select queries

### Step 3: Remove unused variable in bulk-ad-analysis.ts
- Remove `filters` from destructuring on line 56
- Keep only `ads` and `competitorName` variables

### Step 4: Suppress Next.js image warnings with ESLint comments
- Add `eslint-disable-next-line @next/next/no-img-element` comments above each `<img>` tag
- Document why native `<img>` is necessary (external URLs, data URIs, dynamic sources)

### Step 5: Run validation commands
- Execute build command to ensure zero errors
- Verify TypeScript compilation with `pnpm tsc --noEmit`
- Run linter to confirm no violations remain

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `cd /Users/samy/Documents/GitHub/dominad && pnpm build` - Run production build to ensure no TypeScript or ESLint errors
- `pnpm tsc --noEmit` - Verify TypeScript compilation without emitting files
- `pnpm lint` - Run ESLint to check for any remaining violations

## Notes

### Type Safety Strategy
The fix prioritizes type safety by:
1. Using union types for `results` field based on `analysisType`
2. Creating a `ReportMetadata` type for structured metadata
3. Avoiding `any` type entirely in favor of explicit types

### Drizzle ORM Types
Drizzle's query builder returns complex generic types. The fix uses:
- Intermediate variables with explicit types
- Type inference from initial query
- Proper generic types for select operations

### Image Optimization
We're keeping native `<img>` tags because:
1. Images come from external sources (YouTube, Apify)
2. Some images are data URIs (base64-encoded)
3. Next.js Image requires domain configuration for all external sources
4. The performance impact is acceptable for this use case
5. ESLint disable comments document the intentional decision

### Alternative Considered
We considered using Next.js `<Image />` component, but this would require:
- Configuring all external domains in `next.config.js`
- Converting data URIs to blob URLs
- Handling image loading errors differently
- Additional complexity without significant performance gain for this dashboard application
