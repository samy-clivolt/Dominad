# Chore: Remove LatestReports Right Column from Competitor Detail Page

## Chore Description
Remove the `LatestReports` component from the right column (1/4 width) in the `CompetitorDetailPage` layout and update the `AdTimeline` component to take full width (4/4) on the screen. The `LatestReports` component will remain available in the Analysis Sheet (accessible via the "Analysis" button in the `CompetitorHeader`), so removing it from the main layout eliminates redundancy and provides more space for the ad timeline.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

- **`src/app/dashboard/competitors/[id]/page.tsx`** (lines 287-298)
  - This is the main Competitor Detail Page component that contains the layout grid
  - Currently has a 2-column grid (lg:grid-cols-4) with AdTimeline taking 3/4 width and LatestReports taking 1/4 width
  - Need to remove the entire right column div containing LatestReports
  - Need to update AdTimeline container to take full width instead of 3/4 width
  - Import statement for LatestReports on line 12 should be removed

- **`src/components/dashboard/competitor-detail/LatestReports.tsx`**
  - This component is still needed and should NOT be deleted
  - It is used inside the Analysis Sheet in `CompetitorHeader.tsx` (lines 106-111)
  - Verification: Ensure this component is not imported anywhere else after the main page import is removed

- **`src/components/dashboard/competitor-detail/CompetitorHeader.tsx`** (lines 106-111)
  - This file uses LatestReports inside the Analysis Sheet
  - No changes needed, just verify it continues to work after the main page changes

### New Files
No new files need to be created for this chore.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Remove LatestReports import from CompetitorDetailPage
- Open `src/app/dashboard/competitors/[id]/page.tsx`
- Remove the import statement on line 12: `import { LatestReports } from '@/components/dashboard/competitor-detail/LatestReports';`
- This import is no longer needed since LatestReports won't be used in the main page layout

### Step 2: Update the Main Content Grid Layout
- In the same file `src/app/dashboard/competitors/[id]/page.tsx`, locate the "Main Content Grid" section (lines 287-298)
- Remove the entire grid layout that creates the 2-column structure
- Replace the grid with a single full-width container for AdTimeline only
- Current code structure to replace:
  ```tsx
  {/* Main Content Grid */}
  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
    {/* Left Column - AdTimeline (3/4 width on large screens) */}
    <div className="lg:col-span-3 space-y-6">
      <AdTimeline ads={allAds} />
    </div>

    {/* Right Column - LatestReports only (1/4 width on large screens) */}
    <div className="lg:col-span-1 space-y-6">
      <LatestReports competitorId={competitor.id} competitorName={competitor.name} />
    </div>
  </div>
  ```
- New code structure:
  ```tsx
  {/* Ad Timeline - Full Width */}
  <AdTimeline ads={allAds} />
  ```

### Step 3: Verify LatestReports is still accessible in the Analysis Sheet
- Open `src/components/dashboard/competitor-detail/CompetitorHeader.tsx`
- Verify that LatestReports is still imported on line 21
- Verify that LatestReports is still rendered inside the Sheet component (lines 106-111)
- Ensure the component receives the correct props: `competitorId` and `competitorName`

### Step 4: Verify no other files import or use LatestReports from the main layout
- Search the codebase for any other imports of LatestReports
- Ensure it's only imported in `CompetitorHeader.tsx` after our changes
- Check that removing it from the main page doesn't break any other functionality

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc` - Run TypeScript compiler to check for type errors and ensure all imports are valid
- `pnpm lint` - Run ESLint to ensure code quality and catch any unused imports
- `pnpm build` - Build the Next.js application to ensure there are no build-time errors
- Manual verification: Start the dev server with `pnpm dev` and navigate to any competitor detail page (e.g., `/dashboard/competitors/[any-competitor-id]`) to visually verify:
  - AdTimeline component takes full width of the page
  - No right column with LatestReports is visible
  - The Analysis Sheet button in the header still opens and displays LatestReports inside the sheet
  - All responsive breakpoints work correctly (mobile, tablet, desktop)

## Notes
- This change improves the user experience by giving more space to the Ad Timeline, which is the primary content on the competitor detail page
- The LatestReports component remains accessible via the Analysis Sheet, preventing any loss of functionality
- The grid layout can be easily restored in the future if needed by reverting these changes
- The responsive design will automatically adjust since AdTimeline already handles responsive layouts internally (as seen in `AdTimeline.tsx` lines 201, 158)
- Consider that the `InsightsDashboard` component (line 301 in page.tsx) will still render full-width below the AdTimeline, maintaining the existing page flow
