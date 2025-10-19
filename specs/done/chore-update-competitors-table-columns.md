# Chore: Update CompetitorsTable Columns - Replace Actions with Spy and Reports

## Chore Description
Update the `CompetitorsTable` component to replace the existing "Actions" column with two new dedicated columns:
1. **Spy Column**: Contains a button to trigger Google Ads scraping, identical to the "Spy" button in the `CompetitorHeader` component
2. **Reports Column**: Contains a button/link that navigates the user to the Reports page (filtered by that competitor)
3. **Target Countries Enhancement**: Replace text labels with country flag emojis in the "Target Countries" column

This chore improves the UX by providing direct access to key actions from the table view without needing to navigate to the competitor detail page or use dropdown menus.

## Relevant Files
Use these files to resolve the chore:

### Files to Modify

**`src/components/dashboard/competitors/columns.tsx`**
- Main file to modify - defines all table columns including the current "Actions" column (line 207-226)
- Contains the "Target Countries" column (line 141-161) that needs flag emoji replacement
- Uses table meta to access callback functions from parent component
- Imports icons from `lucide-react` and UI components

**`src/components/dashboard/CompetitorsTable.tsx`**
- Parent component that passes meta callbacks to the DataTable
- Currently has `handleRunAnalysis` callback (line 163-172) that could be used for Spy functionality
- Needs to add new handlers for scraping and reports navigation
- Contains dialog states including `WorkflowTriggerDialog` and other competitor management dialogs

**`src/components/dashboard/competitor-detail/CompetitorHeader.tsx`**
- Reference implementation of the "Spy" button (line 78-81)
- Uses `Eye` icon from `lucide-react` with "Spy" label
- Triggers `onScrape` callback when clicked
- Shows the exact pattern to replicate in the table column

**`src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx`**
- Dialog component used for configuring Google Ads scraping
- Will need to be imported and used in `CompetitorsTable.tsx`
- Takes competitor, open state, onOpenChange, and onScrapeComplete as props
- Contains form for selecting region, date range, results limit, and ad formats

**`src/lib/dashboard/constants.ts`**
- Contains the `COUNTRIES` array with country codes and labels (line 21-67)
- Will be used to create a mapping function from country code to flag emoji
- Country codes follow ISO 3166-1 alpha-2 standard

### New Files

**`src/lib/dashboard/country-flags.ts`**
- New utility file to create a mapping from country codes to flag emojis
- Will export a `getCountryFlag(code: string): string` function
- Uses Unicode regional indicator symbols to convert ISO codes to flags (e.g., "US" → 🇺🇸)
- Formula: Each letter maps to a Unicode character (A=🇦, B=🇧, etc.)

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create Country Flag Utility Function
- Create new file `src/lib/dashboard/country-flags.ts`
- Implement `getCountryFlag(countryCode: string): string` function that converts ISO 3166-1 alpha-2 country codes to flag emojis
- The conversion uses Unicode Regional Indicator Symbols: each letter A-Z maps to U+1F1E6 to U+1F1FF
- For example: "US" → U+1F1FA U+1F1F8 → 🇺🇸
- Handle edge cases: return empty string for invalid/missing codes
- Add JSDoc documentation explaining the conversion logic
- Export the function for use in columns.tsx

### Step 2: Update Target Countries Column to Display Flags
- Open `src/components/dashboard/competitors/columns.tsx`
- Import the `getCountryFlag` function from `@/lib/dashboard/country-flags`
- Locate the `targetCountries` column definition (around line 141-161)
- Modify the cell renderer to:
  - Map each country code to its flag emoji using `getCountryFlag(country)`
  - Display flags instead of country codes in Badge components
  - Keep the "+X" badge for overflow countries unchanged
  - Add a title attribute to each flag badge showing the country name for accessibility
- Test that flags display correctly for all countries in the COUNTRIES constant

### Step 3: Remove Existing Actions Column
- Open `src/components/dashboard/competitors/columns.tsx`
- Locate the `actions` column with id "actions" (line 279-314)
- Delete the entire column definition including:
  - The DropdownMenu with "Open menu" trigger
  - DropdownMenuItems for "Copy advertiser ID", "View details", "Edit competitor", "Delete competitor"
- Note: The `runAnalysis` column (line 207-226) will remain for now as it's a different action column

### Step 4: Add Spy Column to CompetitorsTable
- Open `src/components/dashboard/competitors/columns.tsx`
- After the `runAnalysis` column (around line 226), add a new column with id "spy"
- Column configuration:
  - Header: "Spy"
  - Cell: Button with `Eye` icon (import from `lucide-react`) and "Spy" text label
  - Button variant: "outline", size: "sm"
  - Click handler: calls `meta?.onScrape?.(competitor)` from table meta
  - enableSorting: false
- Import `Eye` icon from `lucide-react` at the top of the file

### Step 5: Add Reports Column to CompetitorsTable
- In `src/components/dashboard/competitors/columns.tsx`
- After the newly created "spy" column, add a new column with id "reports"
- Column configuration:
  - Header: "Reports"
  - Cell: Link wrapped in Button component
  - Uses Next.js `Link` component (already imported)
  - href: `/dashboard/reports?competitorId=${row.original.id}` (to filter reports by competitor)
  - Button variant: "ghost", size: "sm"
  - Icon: `FileText` from `lucide-react` with "Reports" text label
  - enableSorting: false
- Import `FileText` icon from `lucide-react` at the top of the file

### Step 6: Add Scraping Handler to CompetitorsTable Component
- Open `src/components/dashboard/CompetitorsTable.tsx`
- Import `GoogleAdsScrapeDialog` from `@/components/dashboard/competitor-detail/GoogleAdsScrapeDialog`
- Add new state: `const [scrapeDialogOpen, setScrapeDialogOpen] = useState(false);`
- Create new handler function `handleScrape`:
  ```typescript
  const handleScrape = (competitor: Competitor) => {
    logUserInteraction('CompetitorsTable', 'scrape-clicked', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitor.name,
    });
    setSelectedCompetitor(competitor);
    setScrapeDialogOpen(true);
  };
  ```
- Create scrape complete handler `handleScrapeComplete`:
  ```typescript
  const handleScrapeComplete = (ads: Ad[]) => {
    if (!selectedCompetitor) return;
    toast.success(`Successfully scraped ads!`, {
      description: `${ads.length} ads scraped for ${selectedCompetitor.name}`,
    });
    // Optionally refresh competitor data here
  };
  ```
- Add `onScrape: handleScrape` to the DataTable meta object (line 186-191)
- Import the `Ad` type from `@/lib/dashboard/types`

### Step 7: Add GoogleAdsScrapeDialog to CompetitorsTable
- In `src/components/dashboard/CompetitorsTable.tsx`
- In the JSX return, after the existing dialogs (around line 214), add:
  ```tsx
  <GoogleAdsScrapeDialog
    competitor={selectedCompetitor}
    open={scrapeDialogOpen}
    onOpenChange={setScrapeDialogOpen}
    onScrapeComplete={handleScrapeComplete}
  />
  ```
- Ensure this dialog is placed alongside other dialogs (WorkflowTriggerDialog, CompetitorFormDialog, DeleteCompetitorDialog)

### Step 8: Update TypeScript Types for Table Meta
- In `src/components/dashboard/competitors/columns.tsx`
- Update the table meta type casting wherever it's used to include the new `onScrape` callback
- Add `onScrape?: (competitor: Competitor) => void` to meta type definitions
- Ensure type safety for both the "spy" and "reports" columns
- The meta object should now include: `onToggleMonitoring`, `onRunAnalysis`, `onEdit`, and `onScrape`

### Step 9: Test Column Order and Alignment
- Verify the final column order in the table makes logical sense:
  1. Select checkbox
  2. View (eye icon)
  3. Name
  4. Domain
  5. Advertiser ID
  6. Industry
  7. Niche
  8. Target Countries (with flags)
  9. Languages
  10. Last Analysis
  11. Run Analysis (existing)
  12. Spy (new)
  13. Reports (new)
  14. Monitoring
  15. Status
- Ensure the new columns are positioned appropriately (after action-related columns, before status columns)

### Step 10: Run Validation Commands
- Execute all validation commands to ensure the chore is complete with zero regressions
- Fix any TypeScript errors, linting issues, or build failures
- Test the application in the browser to verify:
  - Country flags display correctly
  - Spy button opens the GoogleAdsScrapeDialog
  - Reports link navigates to filtered reports page
  - All existing functionality still works (monitoring toggle, run analysis, edit, etc.)

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type-check the entire codebase for TypeScript errors
- `pnpm lint` - Run ESLint to catch any linting issues
- `pnpm build` - Build the application to ensure no build-time errors
- `pnpm dev` - Start the development server and manually test in browser:
  - Navigate to `/dashboard/competitors`
  - Verify country flags appear in Target Countries column
  - Click "Spy" button and verify GoogleAdsScrapeDialog opens
  - Click "Reports" link and verify navigation to reports page with competitorId filter
  - Verify all other table functionality works (sorting, filtering, monitoring toggle, etc.)

## Notes
- **Country Flag Unicode**: The formula for converting ISO codes to flags is: `String.fromCodePoint(...code.toUpperCase().split('').map(c => 0x1F1E6 + c.charCodeAt(0) - 65))` where 0x1F1E6 is the Unicode for regional indicator 'A'
- **Flag Display**: Some older systems/browsers may not render flag emojis correctly - consider adding a fallback to country code text if needed
- **Reports Filtering**: The Reports page should already support `competitorId` query parameter for filtering - verify this works correctly
- **Scraping Dialog**: The GoogleAdsScrapeDialog is already implemented and tested in the competitor detail page, so reusing it should be straightforward
- **Table Performance**: Adding new columns won't significantly impact performance as the data is already loaded
- **Mobile Responsiveness**: Consider how the new columns will look on mobile - the DataTable component should handle responsive behavior automatically
- **Accessibility**: Ensure flag emojis have proper titles/labels for screen readers
- **Existing Actions**: The dropdown menu actions (copy ID, view details, edit, delete) are being removed - ensure these are still accessible elsewhere:
  - Copy ID: Still available via the "Advertiser ID" column (can be selected and copied)
  - View details: Still available via the "View" (eye icon) column and clicking the competitor name
  - Edit: Can be accessed from the competitor detail page
  - Delete: Can be accessed from the competitor detail page or a separate bulk action
