# Chore: Add Edit Functionality with Save Icon to Competitors

## Chore Description
Enable full editing of competitor data in two locations:
1. **Competitors Table** - When clicking "Edit competitor" in the dropdown menu (three dots action menu)
2. **Competitor Detail Page** - When clicking the "Edit" button in the CompetitorHeader component

The edit functionality should:
- Open the existing `CompetitorFormDialog` component in edit mode
- Allow users to edit all competitor fields
- Include a save button with a visual icon/symbol (such as a check mark or save icon)
- Display clear feedback when changes are saved successfully

Currently, the "Edit competitor" menu items exist but are not wired up to open the edit dialog with the selected competitor's data.

## Relevant Files
Use these files to resolve the chore:

- **`src/components/dashboard/competitors/columns.tsx`** (lines 303)
  - Contains the dropdown menu with "Edit competitor" menu item that currently does nothing
  - Need to wire up the onClick handler to trigger edit dialog
  - Need to pass edit handler through table meta

- **`src/components/dashboard/CompetitorsTable.tsx`** (entire file)
  - Main container component that manages state and dialogs
  - Already has `CompetitorFormDialog` integrated with edit mode support
  - Need to add handler functions for edit actions triggered from the table columns
  - Need to pass edit handler to table meta

- **`src/components/dashboard/CompetitorFormDialog.tsx`** (lines 369-387)
  - Dialog component that handles both create and edit modes
  - Already supports edit mode with all fields editable
  - Submit button text already changes based on mode ("Add Competitor" vs "Update Competitor")
  - Need to replace text-only button with icon + text or just icon for save action

- **`src/components/dashboard/competitor-detail/CompetitorHeader.tsx`** (lines 50-53)
  - Contains the "Edit" button in the header
  - Button currently has no onClick handler
  - Need to add props to accept onEdit callback
  - Need to implement onClick handler to trigger edit dialog

- **`src/app/dashboard/competitors/[id]/page.tsx`** (entire file)
  - Competitor detail page component
  - Need to import and integrate `CompetitorFormDialog`
  - Need to add state management for edit dialog
  - Need to pass edit handler to `CompetitorHeader`
  - Need to handle competitor updates from the edit dialog

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Add Save Icon to CompetitorFormDialog Submit Button
- Import appropriate icon from `lucide-react` (use `Save` or `Check` icon)
- Update the submit button in `CompetitorFormDialog.tsx` (lines 378-386) to include the icon
- Position icon to the left of the button text
- Ensure icon displays for both create and edit modes

### Step 2: Wire Edit Handler in CompetitorsTable Component
- Add a new handler function `handleEditCompetitor` in `CompetitorsTable.tsx`
- The handler should:
  - Accept a `Competitor` object as parameter
  - Set `formMode` to `'edit'`
  - Set `selectedCompetitor` to the passed competitor
  - Open the form dialog by setting `formDialogOpen` to `true`
- Pass the edit handler to the DataTable meta alongside existing handlers

### Step 3: Update Table Columns to Trigger Edit Handler
- In `src/components/dashboard/competitors/columns.tsx`, update the "Edit competitor" DropdownMenuItem (line 303)
- Extract the `onEdit` handler from table meta (similar to how `onRunAnalysis` is handled)
- Add onClick handler to the "Edit competitor" menu item
- Call the edit handler with the current competitor

### Step 4: Add Edit Functionality to Competitor Detail Page
- Import `CompetitorFormDialog` in `src/app/dashboard/competitors/[id]/page.tsx`
- Add state variables for:
  - `formDialogOpen` (boolean)
  - `formMode` (set to `'edit'`)
- Create a handler function `handleEditCompetitor` that opens the edit dialog
- Pass this handler to the `CompetitorHeader` component as a prop
- Add the `CompetitorFormDialog` component to the page JSX
- Implement `handleSubmitCompetitor` to update the competitor data (update local state or show toast)

### Step 5: Update CompetitorHeader to Support Edit Action
- Add `onEdit?: () => void` prop to `CompetitorHeaderProps` interface
- Update the "Edit" button onClick to call the `onEdit` prop
- Ensure the button is only clickable when `onEdit` is provided

### Step 6: Test All Edit Entry Points
- Test editing from competitors table dropdown menu
- Test editing from competitor detail page header button
- Verify all competitor fields are editable
- Verify save button displays correct icon
- Verify success toast messages appear after saving
- Verify dialog closes after successful save
- Verify edited data is reflected in the UI

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run build` - Build the Next.js application to ensure no TypeScript errors or build issues
- `pnpm run lint` - Run ESLint to ensure code quality and no linting errors

## Notes
- The `CompetitorFormDialog` component already supports edit mode with all fields editable - no changes needed to the form fields themselves
- The save functionality already works via `handleSubmitCompetitor` in `CompetitorsTable.tsx` - we're just wiring up missing entry points
- Consider using the `Save` icon from lucide-react for the save button for consistency with common UI patterns
- The competitor detail page currently doesn't have state management for editing - this needs to be added
- Since we're using mock data, updates will only persist in component state, not in a database
- Ensure consistent user experience between both edit entry points (table and detail page)
- The edit dialog should pre-populate all fields with existing competitor data when opened
