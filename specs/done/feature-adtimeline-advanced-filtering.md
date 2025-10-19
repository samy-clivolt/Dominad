# Feature: Advanced Filtering for Ad Timeline Component

## Metadata
prompt: `I want to change the filters inside of the AdTimeline component to let the user filter by:
- lenghtness of activity
- number of impressions
- region
- views number (numbers are update inside of the AdCard component)
- keyword on the title/description

we dont need other filters for now.`

## Feature Description
Replace the current filtering system in the `AdTimeline` component with a new advanced filtering interface that allows users to filter ads by:
1. **Activity Length** - Filter ads based on how long they've been running (calculated from first seen to last seen date)
2. **Impressions Range** - Filter ads by their impression counts (using lower/upper bounds from region stats)
3. **Region** - Filter ads by geographic regions where they are displayed
4. **YouTube Views** - Filter video ads by their YouTube view count (fetched dynamically in AdCard)
5. **Text Search** - Search by keywords in ad title and description (existing functionality, refined)

This feature will remove the existing platform and status filters, replacing them with more actionable filters that help users analyze competitor advertising patterns based on reach, geography, and engagement metrics.

## User Story
As a competitive intelligence analyst
I want to filter the ad timeline by activity duration, impressions, regions, and views
So that I can quickly identify high-performing ads, understand geographic targeting strategies, and discover ads that have been running for extended periods

## Problem Statement
The current `AdTimeline` component provides basic filtering (platform, status, date range, text search), but these filters don't help users answer key questions:
- Which ads have been running the longest? (high-performing campaigns)
- Which ads are getting the most impressions in specific regions?
- Which video ads are getting the most YouTube views?
- What regions is my competitor targeting most aggressively?

Users need more sophisticated filtering options that align with their analysis goals: identifying successful campaigns, understanding geographic strategies, and spotting viral or high-engagement content.

## Solution Statement
Implement a new filtering system in `AdTimeline` with the following components:

1. **Activity Length Filter** - Range slider or dropdown with presets (e.g., "New (0-7 days)", "Short (8-30 days)", "Medium (31-90 days)", "Long (90+ days)")
2. **Impressions Range Filter** - Dual-range input with min/max values, allowing users to filter by aggregated impression counts
3. **Region Multi-Select** - Multi-select dropdown populated from unique regions in `ad.regionStats` array
4. **Views Range Filter** - Range input for YouTube view counts (only applies to video ads with `youtubeMetadata`)
5. **Enhanced Text Search** - Keep existing keyword search but remove platform/status filters

The solution will leverage existing data structures (`regionStats`, `youtubeMetadata`) and utility functions (`calculateActivityLength`, `formatImpressionRange`, `aggregateRegionStats`) while introducing new filter logic.

## Relevant Files

### Existing Files to Modify
- **src/components/dashboard/competitor-detail/AdTimeline.tsx** (lines 1-262)
  - Main component where filters are rendered and applied
  - Current filters: searchQuery, platformFilter, statusFilter, dateStart, dateEnd
  - Need to: Remove platformFilter and statusFilter, add new filter state variables, update filter logic

- **src/components/dashboard/competitor-detail/AdCard.tsx** (lines 1-177)
  - Displays individual ad cards with YouTube metadata
  - Already fetches `youtubeMetadata.viewCount` (line 139)
  - Need to: Ensure views data is accessible for filtering (already available via Ad type)

- **src/lib/dashboard/types.ts** (lines 165-187)
  - Contains `Ad` interface with `regionStats` and `views` properties
  - Already supports filtering data: `regionStats`, `views`, `firstSeenDate`, `lastSeenDate`, `impressionsLowerBound`, `impressionsUpperBound`
  - No changes needed, but important reference for filter logic

- **src/lib/dashboard/utils.ts** (lines 481-498)
  - Contains `calculateActivityLength()` utility function
  - Already implemented for activity length calculation
  - Will use this in filtering logic

- **src/components/ui/multi-select.tsx** (lines 1-154)
  - Reusable multi-select component for region filtering
  - Already exists in codebase
  - Will use for region filter implementation

### New Files
None - all changes can be implemented within existing files

## Implementation Plan

### Phase 1: Foundation
1. **Analyze existing data structures** - Review `Ad` interface to confirm all required data is available
2. **Design filter state management** - Plan state variables for each filter type
3. **Design filter UI layout** - Sketch responsive filter controls grid layout

### Phase 2: Core Implementation
1. **Remove old filters** - Delete platform and status filter UI and logic
2. **Add new filter state variables** - Create state for activity length, impressions range, regions, views range
3. **Implement filter UI components** - Build each filter control with appropriate input types
4. **Implement filter logic** - Update `useMemo` hook to apply all new filters
5. **Add utility functions** - Create helper functions for range filtering and region extraction

### Phase 3: Integration
1. **Wire up filter state to UI** - Connect filter inputs to state management
2. **Test filter combinations** - Verify filters work correctly together
3. **Add clear filters functionality** - Update reset function to handle new filters
4. **Optimize performance** - Ensure filtering logic is efficient with large datasets
5. **Add empty state messaging** - Update empty state to reflect new filters

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Update Filter State Variables in AdTimeline Component
- Remove `platformFilter` and `statusFilter` state variables (lines 29-30)
- Remove `dateStart` and `dateEnd` state variables (lines 31-32) - simplify to text search only
- Add `activityLengthFilter` state: `{ min: number | null, max: number | null }`
- Add `impressionsFilter` state: `{ min: number | null, max: number | null }`
- Add `regionsFilter` state: `string[]` (array of selected region codes)
- Add `viewsFilter` state: `{ min: number | null, max: number | null }`

### 2. Create Utility Functions for Filtering
- Add `getActivityLengthInDays(ad: Ad): number` function to calculate days between firstSeenDate and lastSeenDate
- Add `getTotalImpressions(ad: Ad): { min: number, max: number }` function to aggregate impression bounds from regionStats
- Add `getUniqueRegions(ads: Ad[]): string[]` function to extract all unique region codes from ads array
- Add `hasYouTubeViews(ad: Ad): boolean` helper to check if ad has view count data

### 3. Update Filter Logic in useMemo Hook
- Remove platform filter logic (lines 52-55)
- Remove status filter logic (lines 57-60)
- Remove date range filter logic (lines 62-65)
- Add activity length filter logic: filter ads where activity days fall within selected range
- Add impressions filter logic: filter ads where total impressions overlap with selected range
- Add regions filter logic: filter ads that have at least one matching region in their regionStats
- Add views filter logic: filter ads where YouTube views fall within selected range
- Keep search query filter logic (lines 42-50) but enhance to search both title and description

### 4. Build Activity Length Filter UI Component
- Create Select dropdown with preset options: "All", "New (0-7 days)", "Short (8-30 days)", "Medium (31-90 days)", "Long (90+ days)"
- Map preset labels to min/max day ranges
- Wire up to `activityLengthFilter` state
- Add to filter controls grid (replace old platformFilter)

### 5. Build Impressions Range Filter UI Component
- Create two Input components (type="number") for min and max impressions
- Add labels "Min Impressions" and "Max Impressions"
- Add placeholder text with example values (e.g., "1000", "100000")
- Wire up to `impressionsFilter` state
- Add to filter controls grid

### 6. Build Region Multi-Select Filter UI Component
- Use existing `MultiSelect` component from `@/components/ui/multi-select`
- Populate options from `getUniqueRegions(ads)` helper function
- Format region display using region code and name from regionStats
- Wire up to `regionsFilter` state
- Add to filter controls grid

### 7. Build Views Range Filter UI Component
- Create two Input components (type="number") for min and max views
- Add labels "Min Views" and "Max Views"
- Add placeholder text with example values (e.g., "1000", "1000000")
- Wire up to `viewsFilter` state
- Show only for video ads or when video ads are present in dataset
- Add to filter controls grid

### 8. Update Filter Controls Layout
- Remove existing filter grid at lines 122-171
- Create new filter grid with responsive layout:
  - Row 1: Search input (full width on mobile, 50% on tablet+)
  - Row 2: Activity Length Select + Impressions Min/Max inputs
  - Row 3: Region Multi-Select + Views Min/Max inputs
- Ensure proper spacing and alignment with existing CardHeader

### 9. Update Clear Filters Function
- Update `resetFilters()` function (lines 85-92)
- Reset all new filter states to default values
- Update `hasActiveFilters` check (line 94) to include new filters
- Ensure "Clear Filters" button appears when any filter is active

### 10. Update Empty State Messaging
- Update empty state text (lines 206-212) to reference new filter types
- Change "Try adjusting your filters" to mention specific filters (activity, impressions, regions, views)

### 11. Add Filter State to handleFilterChange
- Update `handleFilterChange` function (lines 81-83) to reset pagination when filters change
- Ensure it's called whenever any new filter changes

### 12. Add Type Definitions and Interfaces
- Add `ActivityLengthRange` type: `{ min: number | null, max: number | null }`
- Add `ImpressionRange` type: `{ min: number | null, max: number | null }`
- Add `ViewsRange` type: `{ min: number | null, max: number | null }`
- Update imports to include new utility functions

## Testing Strategy

### Unit Tests
Create tests for the following utility functions:
- `getActivityLengthInDays(ad)` - Test with various date ranges, including same-day ads
- `getTotalImpressions(ad)` - Test aggregation of impression bounds across multiple regions
- `getUniqueRegions(ads)` - Test extraction and deduplication of region codes
- `hasYouTubeViews(ad)` - Test detection of YouTube metadata and view counts

### Integration Tests
Test filter combinations:
- Activity length + impressions range filters together
- Region filter + views filter together
- All filters active simultaneously
- Clearing individual filters vs. clearing all filters
- Filter persistence across pagination

### Edge Cases
- **No ads match filters** - Verify empty state displays correctly
- **Ads without regionStats** - Ensure ads with missing or empty regionStats are handled gracefully
- **Ads without YouTube views** - Video ads without fetched metadata should not break views filter
- **Invalid number inputs** - Handle non-numeric or negative values in range inputs
- **Single region selected** - Ensure region filter works with one or multiple selections
- **Activity length of 0 days** - Ads detected on the same day (firstSeen = lastSeen)
- **Very large impression/view ranges** - Test with realistic large numbers (millions)
- **Mixed ad types** - Ensure views filter only applies to video ads

## Acceptance Criteria
- [ ] Platform and status filters are completely removed from the UI
- [ ] Date range filters are removed (activity length filter replaces this functionality)
- [ ] Activity length filter allows selection of preset ranges (New, Short, Medium, Long)
- [ ] Impressions range filter accepts min/max numeric inputs
- [ ] Region multi-select filter displays all unique regions from the ads dataset
- [ ] Views range filter accepts min/max numeric inputs and only affects video ads
- [ ] Text search continues to work for searching title and description keywords
- [ ] All filters can be used simultaneously and work correctly together
- [ ] "Clear Filters" button resets all new filters
- [ ] Filter state resets pagination to page 1 when changed
- [ ] Empty state message references the new filter types
- [ ] Filter controls are responsive and work on mobile, tablet, and desktop
- [ ] Filter performance is acceptable with 100+ ads in the timeline
- [ ] Ads without regionStats or YouTube views are handled gracefully
- [ ] Badge showing filtered ads count updates correctly

## Validation Commands
Execute these commands to validate the feature is complete:

- `pnpm tsc --noEmit` - Verify TypeScript compilation passes with no errors
- `pnpm lint` - Verify ESLint passes with no errors or warnings
- `pnpm build` - Verify production build completes successfully
- Manual testing: Navigate to `/dashboard/competitors/[id]` and test each filter individually and in combination
- Manual testing: Verify responsive layout on mobile (320px), tablet (768px), and desktop (1024px+)
- Manual testing: Test with competitor that has 0 ads, 1 ad, and 50+ ads
- Manual testing: Test activity length presets map to correct day ranges
- Manual testing: Test impressions filter with various ranges (0-1K, 1K-10K, 10K-100K, 100K+)
- Manual testing: Test region filter with single and multiple selections
- Manual testing: Test views filter only affects video ads
- Manual testing: Verify "Clear Filters" button resets all filters

## Notes

### Data Availability
- **Region Stats**: Available in `ad.regionStats` array (type `ApifyRegionStat[]`)
- **Impressions**: Available in each region stat as `impressions.lowerBound` and `impressions.upperBound`
- **Activity Length**: Calculated from `ad.firstSeenDate` and `ad.lastSeenDate`
- **YouTube Views**: Available in `AdCard` component's `youtubeMetadata.viewCount` state, but this is component-local. Need to ensure views are passed to parent or stored in Ad type.

### Design Considerations
- Use preset ranges for activity length rather than custom date range for better UX
- Impressions and views use range inputs rather than sliders for precision
- Region multi-select allows multiple selections for comparing targeting strategies
- Views filter should indicate it only applies to video ads (helper text or icon)

### Performance Optimization
- Memoize unique regions calculation to avoid recalculating on every render
- Consider debouncing numeric range inputs to reduce filter recalculations
- Ensure filter logic in `useMemo` dependency array only includes actual filter values

### Future Enhancements
- Add "Popular Regions" quick-select buttons for common markets (US, UK, FR, etc.)
- Add histogram or distribution visualization for impressions/views ranges
- Add ability to save and name custom filter combinations
- Add filter presets: "High Performance", "Long Running", "Geographic Focus", etc.
- Add export filtered results to CSV functionality
