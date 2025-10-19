# Chore: Update Competitors View with Enhanced Actions

## Chore Description
Update the competitors table view to add three new features:
1. **Eye Icon Button**: Add an "eye" icon button (using lucide-react's Eye icon) in the table to quickly navigate to the competitor detail page (`/dashboard/competitors/[id]`)
2. **Last Analysis Date**: Display the last analysis date for each competitor with formatting
3. **Run Analysis Button**: Add a button to trigger a new analysis workflow for the competitor
4. **Monitoring Toggle**: Add a checkbox to enable/disable active monitoring for each competitor (this will control whether the competitor status shows as "Monitoring" vs "Active")

These features will enhance the user experience by providing quick access to competitor details, visibility into when analyses were last run, ability to trigger new analyses, and control over monitoring status.

## Relevant Files
Use these files to resolve the chore:

- **`src/components/dashboard/competitors/columns.tsx`** - Contains the table column definitions for the competitors data table. This is where we'll add the new "eye" button column, "last analysis" column, "run analysis" button, and "monitoring" checkbox.

- **`src/lib/dashboard/types.ts`** - Contains TypeScript type definitions including the `Competitor` interface. We need to extend the `Competitor` interface to include:
  - `lastAnalysisDate?: string` - Optional ISO date string for the last analysis
  - `isMonitoring: boolean` - Boolean flag to track if active monitoring is enabled

- **`src/lib/dashboard/data.ts`** - Contains mock competitor data. We need to add the new `lastAnalysisDate` and `isMonitoring` fields to all mock competitors with realistic sample data.

- **`src/components/dashboard/CompetitorsTable.tsx`** - Main competitors table component that manages state and handles actions. We'll need to add handler functions for:
  - Toggling the monitoring status
  - Triggering analysis workflows from the table

- **`src/components/dashboard/competitors/data-table.tsx`** - Generic data table component. No changes needed, but relevant for understanding table structure.

- **`src/components/ui/checkbox.tsx`** - Checkbox UI component (shadcn/ui). May need to be added if not exists.

- **`package.json`** - Project dependencies. Confirms `lucide-react` is available for the Eye icon.

### New Files
No new files need to be created. All changes will be made to existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update Type Definitions
- Open `src/lib/dashboard/types.ts`
- Add two new properties to the `Competitor` interface:
  - `lastAnalysisDate?: string` - Optional ISO date string (e.g., "2024-12-20T10:30:00Z")
  - `isMonitoring: boolean` - Boolean flag for active monitoring status
- Add JSDoc comments for the new fields explaining their purpose

### Step 2: Update Mock Data
- Open `src/lib/dashboard/data.ts`
- Add `lastAnalysisDate` field to all 20 competitors in `mockCompetitors` array
  - Use realistic dates from the past 1-30 days
  - Some competitors should have recent dates (last 7 days), others older
  - Match dates logically with competitor status (Active = recent, Inactive = older or null)
- Add `isMonitoring` field to all competitors
  - Set to `true` for competitors with status "Monitoring" or "Active"
  - Set to `false` for competitors with status "Inactive"

### Step 3: Add Eye Icon Column
- Open `src/components/dashboard/competitors/columns.tsx`
- Import `Eye` icon from `lucide-react` at the top
- Add a new column definition at the beginning of the columns array (after the select column)
- Column should:
  - Have id: `'view'`
  - Not be sortable or hideable
  - Display an Eye icon button that links to `/dashboard/competitors/${id}`
  - Use `Link` component from `next/link` wrapped in a Button with variant="ghost"
  - Include accessible label "View details"

### Step 4: Add Last Analysis Column
- In `src/components/dashboard/competitors/columns.tsx`
- Add a new column definition after the existing columns but before the status column
- Column should:
  - Have accessorKey: `'lastAnalysisDate'`
  - Have header: "Last Analysis"
  - Be sortable (add sorting button with ArrowUpDown icon)
  - Display formatted date (e.g., "Dec 20, 2024" or "2 days ago")
  - Show "Never" if `lastAnalysisDate` is null/undefined
  - Use a utility function to format dates (create `formatAnalysisDate` function)
  - Add gray text styling for "Never" state

### Step 5: Add Run Analysis Column
- In `src/components/dashboard/competitors/columns.tsx`
- Add a new column definition after the "Last Analysis" column
- Column should:
  - Have id: `'runAnalysis'`
  - Have header: "Actions"
  - Not be sortable
  - Display a Button with "Run Analysis" text (or "Play" icon from lucide-react)
  - Button should be size="sm" and variant="outline"
  - onClick handler should call a callback function passed via table meta
  - Extract competitor data from row to pass to the handler

### Step 6: Add Monitoring Checkbox Column
- In `src/components/dashboard/competitors/columns.tsx`
- Add a new column definition after the status column or integrate near status
- Column should:
  - Have accessorKey: `'isMonitoring'`
  - Have header: "Monitoring"
  - Display a Checkbox component from shadcn/ui
  - Checkbox should be checked based on `row.original.isMonitoring`
  - onCheckedChange handler should call a callback function passed via table meta
  - Include a label "Active monitoring" for accessibility
  - Disabled state if competitor status is "Inactive"

### Step 7: Update CompetitorsTable Component
- Open `src/components/dashboard/CompetitorsTable.tsx`
- Add state handler for toggling monitoring status:
  - `handleToggleMonitoring(competitorId: string, isMonitoring: boolean)`
  - Update competitor in state
  - Show toast notification with success message
  - Update competitor's monitoring status and potentially adjust status field
- Add handler for running analysis:
  - `handleRunAnalysis(competitor: Competitor)`
  - Set `selectedCompetitor` to the competitor
  - Open `workflowDialogOpen` state
  - Pre-populate the workflow dialog with competitor data
- Pass these handlers to the DataTable component via a `meta` prop

### Step 8: Update DataTable to Accept Meta
- Open `src/components/dashboard/CompetitorsTable.tsx`
- When rendering `<DataTable>`, add a `meta` object with the handler functions:
  - `onToggleMonitoring: handleToggleMonitoring`
  - `onRunAnalysis: handleRunAnalysis`
- Check the TanStack Table documentation to ensure meta is passed correctly to table instance

### Step 9: Verify Checkbox Component
- Check if `src/components/ui/checkbox.tsx` exists
- If it doesn't exist, run: `npx shadcn@latest add checkbox`
- Verify the component exports the necessary props (checked, onCheckedChange)

### Step 10: Add Date Formatting Utility
- Open `src/lib/dashboard/utils.ts` (or create if doesn't exist)
- Add a `formatAnalysisDate` function that:
  - Takes an optional ISO date string
  - Returns "Never" if null/undefined
  - Returns relative time for recent dates (e.g., "2 hours ago", "3 days ago")
  - Returns absolute date for older dates (e.g., "Dec 15, 2024")
  - Use native JavaScript `Date` and `Intl.RelativeTimeFormat` or simple calculation
- Export the function

### Step 11: Test the Implementation
- Start the dev server with `npm run dev`
- Navigate to `/dashboard/competitors`
- Verify all new columns appear correctly
- Test the eye icon button navigation
- Test the monitoring checkbox toggle
- Test the "Run Analysis" button
- Verify toast notifications appear
- Check that date formatting works correctly
- Test sorting on the "Last Analysis" column
- Verify accessibility (keyboard navigation, screen reader labels)

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `npm run build` - Build the Next.js application to ensure there are no TypeScript errors or build issues
- `npm run lint` - Run ESLint to check for code quality issues
- Manual testing checklist:
  - Navigate to `/dashboard/competitors` in browser
  - Verify eye icon button appears and links to detail page
  - Verify "Last Analysis" column displays formatted dates
  - Verify "Run Analysis" button appears and opens workflow dialog
  - Verify "Monitoring" checkbox appears and toggles state
  - Verify toast notifications appear on actions
  - Test sorting on "Last Analysis" column
  - Test column visibility toggle in View dropdown
  - Verify responsive design on mobile/tablet

## Notes
- The `lucide-react` package is already installed (version 0.542.0), so the Eye icon and other icons are available
- The project uses `sonner` for toast notifications, which is already configured
- The table uses TanStack Table (React Table v8), which supports column meta for passing callbacks
- Consider adding loading states for the "Run Analysis" button if analysis takes time
- The monitoring toggle directly modifies local state - in production, this should sync with a backend API
- For the date formatting, consider using a library like `date-fns` for more robust formatting, but native JavaScript is sufficient for this implementation
- The checkbox should visually indicate when a competitor is being actively monitored
- Consider adding tooltips to explain what "active monitoring" means to users
- The workflow dialog is already implemented and can be reused for the "Run Analysis" action
