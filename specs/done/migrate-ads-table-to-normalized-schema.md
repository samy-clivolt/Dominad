# Chore: Migrate from Legacy `ads` Table to Normalized Schema

## Chore Description

The application recently refactored the database from a denormalized `ads` table to a normalized schema with three tables: `ad_creatives`, `ad_variations`, and `ad_region_stats`. The scraper successfully populates these new tables, but UI components still query the deprecated `ads` table, resulting in no data being displayed.

**Problem:**
- The legacy `ads` table is empty and deprecated
- UI components (AdTimeline, AdCard, AdsManagementPanel, etc.) query the empty `ads` table via `/api/ads` endpoint
- The `/api/ads` endpoint uses the deprecated `ads` repository
- The normalized schema provides superior data modeling with proper tracking of variations and regional statistics

**Goal:**
- Completely migrate from the `ads` table to the normalized schema (`ad_creatives`, `ad_variations`, `ad_region_stats`)
- Update all API endpoints to query from the normalized schema
- Refactor UI components to consume data from the new schema
- Create data transformation utilities to maintain backward compatibility at the API layer
- Deprecate or remove the legacy `ads` table
- Ensure all ads data displays correctly in the UI with proper variations and regional stats

## Relevant Files

Use these files to resolve the chore:

**Database Schema & Repositories:**
- `src/lib/db/schema.ts` - Contains both legacy `ads` table (deprecated) and new normalized tables (`ad_creatives`, `ad_variations`, `ad_region_stats`). The legacy table is already marked as deprecated with JSDoc comments.
- `src/lib/db/repositories/ads.ts` - Legacy ads repository that queries the deprecated `ads` table. Needs to be updated to act as an adapter/facade over the new repositories.
- `src/lib/db/repositories/ad-creatives.ts` - New repository for querying `ad_creatives` with support for aggregated views. Contains `getCreativesWithDetails()` function that returns denormalized data.
- `src/lib/db/repositories/ad-variations.ts` - Repository for `ad_variations` table operations.
- `src/lib/db/repositories/ad-region-stats.ts` - Repository for `ad_region_stats` table operations.

**API Routes:**
- `src/app/api/ads/route.ts` - Main ads API endpoint (GET for listing, POST for creation). Currently uses deprecated `adsRepository`. Needs refactoring to query normalized schema.
- `src/app/api/ads/[id]/route.ts` - Single ad operations (GET, PATCH, DELETE). Currently uses deprecated `adsRepository`. Needs refactoring to query normalized schema.

**Type Definitions:**
- `src/lib/dashboard/types.ts` - Contains both legacy `Ad` interface (deprecated) and new normalized types (`Creative`, `Variation`, `RegionStat`, `CreativeWithDetails`). Legacy types are already marked as deprecated.

**UI Components (Direct Ad Usage):**
- `src/components/dashboard/competitor-detail/AdTimeline.tsx` - Main timeline component that accepts `Ad[]` prop and displays ads in a grid. Needs to accept `CreativeWithDetails[]` instead.
- `src/components/dashboard/competitor-detail/AdCard.tsx` - Individual ad card component that displays a single `Ad` object. Needs to accept `CreativeWithDetails` and properly display variations.
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Detail dialog for viewing full ad information. Needs to support `CreativeWithDetails` with variations and regional stats tabs.
- `src/components/dashboard/ads/columns.tsx` - Table column definitions for ads data table. Needs column mapping for normalized schema.
- `src/components/dashboard/ads/data-table.tsx` - Generic data table component for ads. May need minor adjustments for new data structure.
- `src/components/dashboard/competitor-detail/AdsManagementPanel.tsx` - Fetches ads from `/api/ads` endpoint. Needs to handle `CreativeWithDetails[]` response format.

**UI Components (Indirect Ad Usage):**
- `src/app/dashboard/competitors/[id]/page.tsx` - Competitor detail page that fetches ads via `getAdsByCompetitorId()`. Needs to pass correct data type to child components.
- `src/components/dashboard/competitor-detail/OverviewCards.tsx` - Overview statistics that may reference ad counts and metrics. May need adjustment for normalized schema.

**Data Utilities:**
- `src/lib/dashboard/data.ts` - Contains `getAdsByCompetitorId()` helper function that fetches from `/api/ads`. This function is used throughout the app and needs to remain backward compatible while internally querying the new schema.
- `src/lib/dashboard/utils.ts` - Utility functions for filtering, formatting, and processing ad data. May need new utilities for working with normalized data.

### New Files

**Data Transformation Layer:**
- `src/lib/dashboard/ad-transformer.ts` - New utility to transform normalized schema (`CreativeWithDetails`) to legacy `Ad` format for backward compatibility. This allows gradual migration of UI components.

## Step by Step Tasks

IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create Data Transformation Layer

Create a new utility file that provides backward-compatible transformation between normalized and legacy formats:

- Create `src/lib/dashboard/ad-transformer.ts` with the following functions:
  - `transformCreativeToAd(creative: CreativeWithDetails): Ad` - Converts a normalized creative to legacy Ad format
  - `transformCreativesToAds(creatives: CreativeWithDetails[]): Ad[]` - Batch transformation
  - `transformAdToCreative(ad: Ad): { creative: NewAdCreative, variations: NewAdVariation[], regionStats: NewAdRegionStat[] }` - Reverse transformation for legacy data import (if needed)
- The transformation should:
  - Map creative fields to ad fields (id, competitorId, platform, status, dates, impressions)
  - Extract first variation as primary title/description for legacy `Ad.title` and `Ad.description`
  - Include all variations in `Ad.variations` array (already supported by legacy type)
  - Include all region stats in `Ad.regionStats` array (already supported by legacy type)
  - Map videoUrl from creative
  - Map previewUrl from creative
  - Use the creative's adType field
  - Preserve all date fields (firstSeenDate, lastSeenDate, detectedDate)

### Step 2: Refactor Legacy Ads Repository as Facade

Update the legacy ads repository to act as a facade over the new normalized repositories:

- Update `src/lib/db/repositories/ads.ts`:
  - Add imports for `ad-creatives`, `ad-variations`, `ad-region-stats` repositories
  - Add import for `ad-transformer` utility
  - Refactor `getByCompetitorId()` to:
    - Call `adCreativesRepository.getCreativesWithDetails(competitorId)`
    - Transform results using `transformCreativesToAds()`
    - Return `Ad[]` for backward compatibility
  - Refactor `getById()` to:
    - Call `adCreativesRepository.getCreativeWithDetails(id)`
    - Transform result using `transformCreativeToAd()`
    - Return `Ad | undefined` for backward compatibility
  - Update `create()` and `createMany()` to:
    - Transform incoming `NewAd` to normalized format using `transformAdToCreative()`
    - Insert into `ad_creatives`, `ad_variations`, `ad_region_stats` tables
    - Return transformed `Ad` for backward compatibility
  - Update `update()` to:
    - Update fields in `ad_creatives` table
    - Update related variations if title/description changed
    - Return transformed `Ad` for backward compatibility
  - Update `remove()` to:
    - Delete from `ad_creatives` (cascades to variations and region stats)
    - Return boolean success indicator
  - Update `upsert()` to use new logic
  - Add JSDoc deprecation warnings to all functions indicating they're facades over normalized schema

### Step 3: Update API Routes to Use Normalized Schema

Refactor API routes to work with the updated repository facade:

- Update `src/app/api/ads/route.ts`:
  - Keep existing imports (no changes needed since repository acts as facade)
  - Update JSDoc comments to indicate the endpoint returns data from normalized schema
  - No functional changes needed - the facade handles transformation
  - Add response type documentation showing the returned `Ad` objects include `variations` and `regionStats` arrays

- Update `src/app/api/ads/[id]/route.ts`:
  - Keep existing imports (no changes needed since repository acts as facade)
  - Update JSDoc comments to indicate the endpoint returns data from normalized schema
  - No functional changes needed - the facade handles transformation
  - Add response type documentation

### Step 4: Verify Data Fetching Functions

Ensure data fetching utilities work correctly with the updated API:

- Review `src/lib/dashboard/data.ts`:
  - The `getAdsByCompetitorId()` function should continue working unchanged
  - It will now receive `Ad[]` objects with populated `variations` and `regionStats` arrays
  - No code changes needed, but add JSDoc comment noting the data source is now normalized schema
  - Verify the function properly handles the enhanced `Ad` objects with nested data

### Step 5: Update Type Definitions Documentation

Update type definitions to clarify the migration path:

- Update `src/lib/dashboard/types.ts`:
  - Add JSDoc to `Ad` interface noting it's now a backward-compatible view over normalized schema
  - Note that `variations` and `regionStats` arrays are now always populated (not optional)
  - Add migration guide comments showing how to transition from `Ad` to `CreativeWithDetails`
  - Ensure `Creative`, `Variation`, `RegionStat`, and `CreativeWithDetails` types are well-documented

### Step 6: Update UI Components to Handle Enhanced Ad Data

Update components to properly display variations and regional stats from the enhanced Ad objects:

- Update `src/components/dashboard/competitor-detail/AdCard.tsx`:
  - Component already uses `ad.variations` and `ad.regionStats` arrays
  - Verify it properly handles the populated arrays (previously they may have been undefined)
  - Ensure headline extraction from `ad.variations?.[0]?.headline` works correctly
  - Ensure region stats aggregation works with the populated `ad.regionStats` array
  - Test that YouTube metadata fetching still works with videoUrl
  - No structural changes needed - just verification

- Update `src/components/dashboard/competitor-detail/AdTimeline.tsx`:
  - Component already accepts `Ad[]` and passes to AdCard
  - No changes needed - will automatically benefit from enhanced data
  - Verify filtering and search work correctly with populated variations
  - Add tooltip or indicator showing number of variations per creative

- Update `src/components/dashboard/ads/AdDetailDialog.tsx`:
  - Component already receives `Ad | null` prop
  - Enhance to display all variations in a tabbed or list view
  - Add regional stats breakdown section showing impression data per region
  - Add time-series visualization if multiple region stat snapshots exist
  - Display all variation headlines, descriptions, and click-through URLs
  - Show first seen / last seen dates for each variation

- Update `src/components/dashboard/ads/columns.tsx`:
  - Review column definitions for compatibility with enhanced Ad data
  - Ensure impressions column correctly displays `impressionsLowerBound` and `impressionsUpperBound`
  - Add column for "Variations Count" showing `ad.variations.length`
  - Add column for "Regions" showing `ad.regions.length` or region list
  - Ensure date columns properly format `detectedDate`, `firstSeenDate`, `lastSeenDate`

- Update `src/components/dashboard/competitor-detail/AdsManagementPanel.tsx`:
  - Component already fetches from `/api/ads?competitorId=X`
  - Verify it handles the enhanced `Ad[]` response correctly
  - No structural changes needed - just verification
  - Test delete functionality works with normalized schema (cascade delete)

- Update `src/components/dashboard/competitor-detail/OverviewCards.tsx`:
  - Component receives `ads: Ad[]` prop for statistics
  - Verify it correctly counts active ads
  - Update to show total variations count across all ads
  - Update to show unique regions count
  - No major structural changes needed

### Step 7: Update Page Component Data Flow

Ensure the competitor detail page correctly orchestrates data fetching:

- Update `src/app/dashboard/competitors/[id]/page.tsx`:
  - Component calls `getAdsByCompetitorId()` which now returns enhanced `Ad[]`
  - No changes needed - already compatible
  - Verify `allAds` state contains proper data with variations and region stats
  - Verify `handleScrapeComplete()` properly refreshes with new data
  - Test that the page renders correctly with populated nested data

### Step 8: Create Database Migration (Optional)

Optionally deprecate or remove the legacy `ads` table:

- Option A: Keep `ads` table for backward compatibility
  - No migration needed
  - Leave table definition in schema with `@deprecated` JSDoc
  - The facade pattern allows gradual migration

- Option B: Remove `ads` table completely (cleaner, recommended)
  - Create migration file `drizzle/000X_remove_ads_table.sql`
  - Add `DROP TABLE IF EXISTS ads;` statement
  - Update `src/lib/db/schema.ts` to comment out or remove the `ads` table definition
  - Update `src/lib/db/schema.ts` to remove deprecated `Ad` and `NewAd` type exports
  - Remove `src/lib/db/repositories/ads.ts` entirely
  - Update all imports to use `ad-creatives` repository directly
  - Run `pnpm db:generate` to generate new migration
  - Run `pnpm db:push` to apply migration

**Recommendation:** Use Option A initially to ensure everything works, then migrate to Option B in a follow-up task.

### Step 9: Update Dashboard Utilities

Verify and update utility functions for the new data structure:

- Review `src/lib/dashboard/utils.ts`:
  - Verify `filterAdsByDateRange()` works with enhanced `Ad` objects
  - Verify `formatRelativeDate()` works correctly
  - Verify `formatImpressionRange()` handles the impressions fields
  - Verify `getStatusColor()` works with ad status
  - Add new utility functions if needed:
    - `getVariationsCount(ad: Ad): number` - Count variations
    - `getRegionsCount(ad: Ad): number` - Count unique regions
    - `getLatestVariation(ad: Ad): Variation | undefined` - Get most recent variation
    - `aggregateRegionStats(regionStats: RegionStat[]): { totalLower: number, totalUpper: number }` - Aggregate impressions across regions

### Step 10: Validation Commands

Execute every command to validate the chore is complete with zero regressions.

## Validation Commands

Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compilation has no errors
- `pnpm lint` - Verify ESLint passes with no warnings or errors
- `pnpm db:push` - Verify database schema is up to date (if migration was created)
- `pnpm build` - Verify production build completes successfully
- Manual testing:
  - Start dev server with `pnpm dev`
  - Navigate to competitor detail page (`/dashboard/competitors/[id]`)
  - Verify ads display correctly in AdTimeline component
  - Verify AdCard displays thumbnail, headline from first variation, and stats
  - Click on an ad card to open AdDetailDialog
  - Verify AdDetailDialog shows all variations and regional stats
  - Verify AdsManagementPanel table displays ads with correct data
  - Test delete ad functionality
  - Test scraping new ads via GoogleAdsScrapeDialog
  - Verify newly scraped ads appear in UI immediately after scraping
  - Verify overview cards show correct ad counts, variations, and regions
  - Test filtering and search in AdTimeline
  - Verify no console errors or warnings

## Notes

**Why Facade Pattern?**
The facade pattern (Step 2) allows the legacy `ads` repository to remain as a compatibility layer while internally using the new normalized schema. This provides:
- Backward compatibility for existing code
- Gradual migration path without breaking changes
- Single source of truth (normalized schema) with multiple views
- Easy rollback if issues are discovered

**Data Transformation Strategy:**
The transformation layer converts normalized data to the legacy `Ad` format, but enhances it with populated `variations` and `regionStats` arrays. This means:
- Existing components get richer data automatically
- Components can be gradually updated to leverage the enhanced data
- No breaking changes to component props or API contracts

**Future Optimization:**
After verifying everything works with the facade pattern, consider:
- Migrating components to use `CreativeWithDetails` type directly
- Removing the ads repository facade
- Updating API endpoints to return `Creative[]` instead of `Ad[]`
- Removing the legacy `Ad` type entirely
- This provides full benefits of normalized schema without compatibility overhead

**Testing Priority:**
Focus testing on:
1. Competitor detail page - primary user-facing view
2. Ad timeline and cards - most frequently used components
3. Ad detail dialog - ensure all nested data displays correctly
4. Scraping workflow - verify new data flows correctly from scraper to UI
5. Delete operations - ensure cascade deletes work properly

**Performance Considerations:**
The `getCreativesWithDetails()` function performs multiple queries to fetch variations and region stats. For production:
- Consider implementing database JOINs for better performance
- Add pagination if displaying large numbers of ads
- Implement query result caching if needed
- Monitor query performance with large datasets

**Rollback Plan:**
If issues are discovered:
1. The legacy `ads` table still exists in schema
2. The facade pattern allows quick revert by pointing back to old table
3. No data loss occurs - normalized data is the source of truth
4. Simply update repository functions to query `ads` table again if needed
