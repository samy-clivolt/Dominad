# Chore: Update Competitors Table Styling and Column Display

## Chore Description
Update the competitors table on the `/dashboard/competitors` page to:
1. Apply consistent font size and weight across all table columns
2. Remove the following columns from display: `domain`, `googleAdvertiserId`, and `status`
3. Optimize the default table width to eliminate the need for horizontal scrolling

The goal is to create a cleaner, more focused table view that displays only the essential competitor information without requiring users to scroll horizontally.

## Relevant Files
Use these files to resolve the chore:

- **src/components/dashboard/competitors/columns.tsx** (Primary changes)
  - Contains the column definitions for the competitors table
  - Need to remove/hide the `domain`, `googleAdvertiserId`, and `status` columns
  - Need to standardize font sizes and weights across all column cells

- **src/components/dashboard/competitors/data-table.tsx** (Secondary changes)
  - Contains the DataTable component that renders the table
  - May need to adjust initial column visibility state to hide specified columns by default
  - Contains the table filter/search UI

- **src/lib/dashboard/types.ts** (Reference only)
  - Contains the Competitor type definition
  - No changes needed, but useful for understanding data structure

- **src/lib/dashboard/data.ts** (Reference only)
  - Contains mock competitors data
  - No changes needed, but useful for testing

- **src/app/dashboard/competitors/page.tsx** (Reference only)
  - The page that uses the CompetitorsTable component
  - No changes needed

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Hide unwanted columns in the table definition
- Open `src/components/dashboard/competitors/columns.tsx`
- Locate the column definitions for `domain` (lines 79-107), `googleAdvertiserId` (lines 108-116), and `status` (lines 249-272)
- Set the initial visibility of these columns to hidden by adding `meta: { hidden: true }` or by setting `enableHiding: true` and handling visibility through the data-table component
- Alternatively, remove these column definitions entirely from the columns array if they should never be visible

### Step 2: Standardize font styling across all table cells
- In `src/components/dashboard/competitors/columns.tsx`, review all column cell renderers
- Ensure consistent Tailwind CSS classes for font size and weight across all cells
- Current inconsistencies to fix:
  - Name column (line 70-77): Has `font-medium` but should match other text columns
  - Advertiser ID column (line 112-115): Uses `text-xs font-mono` which is smaller
  - Badge components (lines 143-151, 163-173, 270): May have custom sizes
  - Code blocks and links may have varying font sizes
- Apply a consistent base font size (likely `text-sm`) and weight (likely `font-normal` for data, `font-medium` for headers) across all column cells
- Remove special font sizing like `text-xs` unless there's a strong reason to keep it

### Step 3: Update initial column visibility state
- Open `src/components/dashboard/competitors/data-table.tsx`
- Locate the `columnVisibility` state initialization (line 54)
- Set the initial state to hide the removed columns by default:
  ```typescript
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    domain: false,
    googleAdvertiserId: false,
    status: false,
  });
  ```
- This ensures these columns are hidden even if they're still defined in the columns array

### Step 4: Verify table layout without horizontal scroll
- Start the development server with `pnpm dev`
- Navigate to `/dashboard/competitors` in the browser
- Verify that the table displays without requiring horizontal scrolling
- Check that all visible columns have consistent font sizes and weights
- Ensure the removed columns (domain, advertiser ID, status) are not displayed
- Test the column visibility dropdown in the "View" menu to ensure it works correctly
- Verify that the table is responsive and looks good on different screen sizes

### Step 5: Run validation commands
- Run the build command to ensure no TypeScript errors were introduced
- Test the application thoroughly to confirm all functionality works as expected

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm build` - Build the project to check for TypeScript errors and ensure all imports are valid
- `pnpm lint` - Run ESLint to ensure code quality and consistency

## Notes
- The columns should be hidden via the `columnVisibility` state rather than removed entirely, so they can still be toggled on via the "View" dropdown menu if needed in the future
- If the table still requires horizontal scrolling after hiding the three columns, consider reducing the width of other columns (like targetCountries, targetLanguages) or making them wrap their content
- Ensure the "Actions" column and "Run Analysis" buttons remain fully functional after the changes
- The consistent font styling should make the table easier to scan and read
- Test with the mock data to ensure the table renders correctly with the 20 competitors in the dataset
