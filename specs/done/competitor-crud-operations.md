# Chore: Add CRUD Operations for Competitors with Enhanced Parameters

## Chore Description
Implement comprehensive CRUD (Create, Read, Update, Delete) operations for the competitors feature with enhanced data fields. This includes:
- Creating new competitor forms with validation
- Editing existing competitor information
- Deleting competitors with confirmation
- Auto-formatting domain field (removing https:// protocol)
- Removing the Market Share field entirely
- Adding new fields: target countries (multi-select), target languages (multi-select), niche, industry
- Adding a 'Enrich Website' button that opens the workflow parameters dialog
- Using shadcn/ui components (Form, Dialog, MultiSelect, Input)
- Validating and normalizing domain input
- Updating TypeScript types for the new competitor schema

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

1. **src/lib/dashboard/types.ts** - TypeScript type definitions
   - Remove `marketShare` field from `Competitor` interface
   - Add `targetCountries: string[]` field
   - Add `targetLanguages: string[]` field
   - Add `niche: string` field
   - Add `industry: string` field
   - Add `domain: string` field (normalized version without protocol)

2. **src/lib/dashboard/data.ts** - Mock data
   - Update `mockCompetitors` array to use new schema
   - Remove `marketShare` from all competitors
   - Add sample data for new fields (targetCountries, targetLanguages, niche, industry)
   - Add normalized `domain` field

3. **src/components/dashboard/CompetitorsTable.tsx** - Main table component
   - Remove Market Share column
   - Add columns for: niche, industry, target countries, target languages
   - Add Edit and Delete action buttons
   - Update sorting logic to remove marketShare references
   - Replace "New Analysis" button with "Scrape Website" button
   - Wire up CRUD operations (create, edit, delete)

4. **src/lib/dashboard/workflow.ts** - Workflow utilities
   - Add domain normalization utility function `normalizeDomain(url: string): string`
   - Update validation functions to work with new schema

5. **src/components/dashboard/WorkflowTriggerDialog.tsx** - Workflow dialog
   - Update to use normalized domain field
   - Ensure compatibility with new competitor schema

### New Files to Create

1. **src/components/ui/multi-select.tsx** - Multi-select component
   - Install shadcn/ui multi-select component or create custom implementation
   - Support for selecting multiple countries/languages
   - Search/filter functionality
   - Badge display for selected items

2. **src/components/dashboard/CompetitorFormDialog.tsx** - Create/Edit dialog
   - Reusable dialog for both creating new and editing existing competitors
   - Form fields: name, website/domain (auto-formatted), Google Advertiser ID, target countries (multi-select), target languages (multi-select), niche, industry, status
   - Domain normalization on input (strips https://, http://, www.)
   - Form validation using Zod schema
   - Integration with react-hook-form
   - Differentiate between "Create" and "Edit" modes

3. **src/components/dashboard/DeleteCompetitorDialog.tsx** - Delete confirmation dialog
   - Confirmation dialog before deleting a competitor
   - Display competitor name for confirmation
   - Cancel and confirm actions
   - Handle delete operation

4. **src/lib/dashboard/utils.ts** - Utility functions
   - `normalizeDomain(url: string): string` - Strips protocol and www from URL
   - `formatDomainForDisplay(domain: string): string` - Formats domain for display
   - `validateDomain(domain: string): boolean` - Validates domain format
   - Country and language data constants (ISO codes with labels)

5. **src/lib/dashboard/constants.ts** - Data constants
   - `COUNTRIES` - Array of country options with code and label
   - `LANGUAGES` - Array of language options with code and label
   - `INDUSTRIES` - Array of industry options
   - `NICHES` - Array of common niche options

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create Constants and Utility Functions
- Create `src/lib/dashboard/constants.ts` with COUNTRIES, LANGUAGES, INDUSTRIES, and NICHES arrays
- Create `src/lib/dashboard/utils.ts` with domain normalization, formatting, and validation utilities
- Add comprehensive JSDoc documentation for all utilities
- Ensure constants use proper TypeScript typing

### 2. Install Multi-Select Component
- Check if shadcn/ui has a multi-select component available
- If available, install using `npx shadcn@latest add` command
- If not available, create custom multi-select component at `src/components/ui/multi-select.tsx`
- Component should support search, badges, and keyboard navigation

### 3. Update TypeScript Types
- Update `src/lib/dashboard/types.ts` to modify `Competitor` interface
- Remove `marketShare: number` field
- Add new fields: `domain: string`, `targetCountries: string[]`, `targetLanguages: string[]`, `niche: string`, `industry: string`
- Ensure backward compatibility where needed
- Update JSDoc documentation for the interface

### 4. Update Mock Data
- Modify `src/lib/dashboard/data.ts` to update all `mockCompetitors` entries
- Remove `marketShare` from all competitors
- Add sample values for: domain (normalized), targetCountries, targetLanguages, niche, industry
- Ensure data is realistic and diverse for testing

### 5. Create Competitor Form Dialog Component
- Create `src/components/dashboard/CompetitorFormDialog.tsx`
- Implement form with fields: name, website (auto-normalizes to domain), googleAdvertiserId, targetCountries (multi-select), targetLanguages (multi-select), niche (select), industry (select), status (select)
- Use Zod schema for validation
- Integrate react-hook-form with zodResolver
- Implement domain normalization on change/blur
- Support both create and edit modes (controlled by props)
- Add proper loading states and error handling

### 6. Create Delete Confirmation Dialog
- Create `src/components/dashboard/DeleteCompetitorDialog.tsx`
- Simple confirmation dialog with competitor name display
- Cancel and Delete buttons
- Handle delete callback prop
- Add warning styling and icon

### 7. Update Competitors Table Component
- Modify `src/components/dashboard/CompetitorsTable.tsx`
- Remove Market Share column from table header and body
- Add columns for: Niche, Industry, Target Countries (badges), Target Languages (badges)
- Replace "New Analysis" button with "Scrape Website" button (opens WorkflowTriggerDialog)
- Add "Add Competitor" button in the filters/actions section
- Add Edit icon button in the actions column
- Add Delete icon button in the actions column
- Implement state management for create/edit/delete dialogs
- Update sorting to remove marketShare and add new sortable fields
- Handle domain display (show without protocol)

### 8. Update Workflow Integration
- Update `src/lib/dashboard/workflow.ts` to add domain utility if not in utils.ts
- Ensure WorkflowParameters interface is compatible with new schema
- Update validation functions to work with domain instead of full website URL

### 9. Update Workflow Trigger Dialog
- Modify `src/components/dashboard/WorkflowTriggerDialog.tsx`
- Update to use domain field from new competitor schema
- Ensure form validation works with normalized domain
- Update display to show properly formatted website URL

### 10. Test All CRUD Operations
- Test creating a new competitor with all fields
- Verify domain auto-formatting works (strips https://, http://, www.)
- Test editing existing competitors
- Test deleting competitors with confirmation
- Verify multi-select works for countries and languages
- Test form validation (required fields, domain format, Google Advertiser ID format)
- Test "Scrape Website" button opens workflow dialog correctly
- Verify all table columns display correctly
- Test sorting and filtering with new schema

### 11. Run Validation Commands
- Execute validation commands to ensure zero regressions
- Fix any TypeScript errors
- Fix any linting issues
- Ensure build completes successfully

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `npm run build` - Build the application to check for TypeScript errors and ensure all components compile correctly
- `npm run lint` - Run ESLint to verify code quality and catch any linting issues

## Notes

### Domain Normalization Logic
The domain normalization should strip:
- `https://` prefix
- `http://` prefix
- `www.` prefix
- Trailing slashes

Example: `https://www.example.com/` → `example.com`

### Multi-Select Component Options
If shadcn/ui doesn't have a multi-select component, implement a custom one using:
- Radix UI Popover for the dropdown
- Radix UI Checkbox for selections
- Input for search/filter
- Badge components for selected items display

### Google Advertiser ID Validation
Keep the existing validation: `AR-` prefix followed by exactly 10 digits

### Data Persistence
Currently using mock data in memory. CRUD operations should:
- Update the local state
- Show success/error toast notifications
- In the future, these will call backend API endpoints

### Accessibility
Ensure all forms and dialogs:
- Have proper ARIA labels
- Support keyboard navigation
- Provide clear error messages
- Have focus management

### Responsive Design
All new components should:
- Work on mobile, tablet, and desktop
- Use responsive Tailwind classes
- Maintain usability on small screens
