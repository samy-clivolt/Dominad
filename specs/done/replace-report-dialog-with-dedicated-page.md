# Chore: Replace Report Detail Dialog with Dedicated Page

## Chore Description
Replace the `ReportDetailDialog` component with a dedicated report detail page at `/dashboard/reports/[id]`. The current implementation uses a modal dialog to display report information, which is limiting for displaying comprehensive report data and analyzed ads. The new page will:

1. Create a dynamic route at `/dashboard/reports/[id]` to display individual report details
2. Display report metadata (name, date, type, status, competitor, analysis type)
3. Show analysis results and insights in a well-designed layout using shadcn components
4. Display analyzed ads with their IDs and provide clickable links to view each ad's full analysis
5. Remove the dialog-based approach entirely
6. Update the reports table to navigate to the dedicated page instead of opening a dialog
7. Ensure all data is fetched from the dev.db database

## Relevant Files
Use these files to resolve the chore:

**Files to modify:**
- `src/app/dashboard/reports/page.tsx` - Remove dialog state management and update to navigate to dedicated pages instead of opening dialogs
- `src/components/dashboard/ReportsTable.tsx` - Update to navigate to report detail pages instead of triggering dialog open
- `src/components/dashboard/reports/columns.tsx` - Update the "View" action to navigate to report detail page
- `src/components/dashboard/reports/data-table.tsx` - Update row click handler to navigate to report detail page instead of opening dialog
- `src/app/api/reports/[id]/route.ts` - Already implemented correctly to fetch report with associated ad IDs

**Files to delete:**
- `src/components/dashboard/reports/ReportDetailDialog.tsx` - Delete this dialog component entirely

### New Files

**New page component:**
- `src/app/dashboard/reports/[id]/page.tsx` - New dynamic route page component for displaying report details

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create the dedicated report detail page
Create a new page at `src/app/dashboard/reports/[id]/page.tsx` that:
- Accepts dynamic route parameter `[id]` for the report ID
- Fetches the report data from `/api/reports/[id]` which returns the report with associated ad IDs
- Fetches ad details for each ad ID from `/api/ads/[id]` to get ad metadata
- Displays report metadata in a header section with badges for type, status, and analysis type
- Shows analysis results in expandable/collapsible sections using shadcn Card components
- Displays insights as a formatted list
- Shows analyzed ads in a grid/list with:
  - Ad ID displayed prominently
  - Ad title and platform
  - Clickable link to view the ad analysis (opens AdDetailDialog or navigates to ad detail if exists)
  - Preview thumbnail if available
- Uses shadcn components: Card, Badge, Button, Separator, Skeleton (for loading states)
- Implements proper loading and error states
- Includes a breadcrumb navigation back to reports list
- Follows the same layout pattern as the competitor detail page (`src/app/dashboard/competitors/[id]/page.tsx`)

### Step 2: Update the reports table to navigate instead of opening dialog
Modify `src/components/dashboard/reports/data-table.tsx`:
- Change the `onRowClick` handler to use Next.js router navigation
- Navigate to `/dashboard/reports/[id]` when a row is clicked
- Remove dialog-related functionality

### Step 3: Update the reports table columns
Modify `src/components/dashboard/reports/columns.tsx`:
- Update the "View" action button in the actions column
- Change the onClick handler to navigate to `/dashboard/reports/[id]` using Next.js router
- Remove the `onViewDetails` handler logic that was passing dialog callbacks

### Step 4: Update the reports page to remove dialog
Modify `src/app/dashboard/reports/page.tsx`:
- Remove all dialog-related state (`selectedReport`, `dialogOpen`, `setDialogOpen`)
- Remove the `handleViewReport` function
- Remove the `onViewReport` prop passed to `ReportsTable`
- Remove the `ReportDetailDialog` component import and JSX
- Update `ReportsTable` to not accept `onViewReport` prop

### Step 5: Update ReportsTable component
Modify `src/components/dashboard/ReportsTable.tsx`:
- Remove the `onViewReport` optional prop
- Remove the prop from the DataTable component call
- The component should only render the DataTable with columns and data

### Step 6: Delete the ReportDetailDialog component
Delete the file `src/components/dashboard/reports/ReportDetailDialog.tsx`:
- This component is no longer needed as we're using a dedicated page

### Step 7: Create API route for fetching ad details (if needed)
Check if `/api/ads/[id]/route.ts` exists and properly returns ad details:
- If it exists, verify it returns complete ad data
- If it doesn't exist, create it to support fetching individual ad details for display on report page

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type check all TypeScript files to ensure no type errors
- `pnpm run lint` - Run ESLint to ensure code quality and catch any issues
- `pnpm run build` - Build the Next.js application to ensure no build errors
- Navigate to `http://localhost:3000/dashboard/reports` and click on a report - Verify it navigates to the dedicated page
- Navigate to `http://localhost:3000/dashboard/reports/[valid-report-id]` - Verify the page displays report details correctly
- Verify all ad IDs are displayed with clickable links on the report detail page
- Verify clicking an ad ID/link opens the ad analysis (AdDetailDialog or navigates to ad detail)
- Verify the breadcrumb navigation back to reports works correctly
- Verify no dialog appears when clicking on reports in the table

## Notes
- The report detail page should follow the same responsive design patterns as the competitor detail page
- Use `Suspense` boundaries for loading states if needed
- The ad links should open the `AdDetailDialog` component (already exists at `src/components/dashboard/ads/AdDetailDialog.tsx`)
- Consider implementing a "Back to Reports" button using Next.js router or Link component
- The API route `/api/reports/[id]` already returns `adIds` array through the `getWithAds` repository method
- Ensure proper error handling for cases where report or ads don't exist
- The layout should be responsive and work well on mobile, tablet, and desktop screens
- Use consistent spacing and typography with the rest of the dashboard
- The database queries should use the existing dev.db database through Drizzle ORM repositories
