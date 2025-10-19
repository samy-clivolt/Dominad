# Chore: Competitors Tracker Page with Workflow Trigger Functionality

## Chore Description
Enhance the existing Competitors Tracker page by adding a Google Advertiser ID field to the competitor model and implementing workflow trigger functionality. The page will display a data table with competitor information including the new Google Advertiser ID field, and each row will have a "New Analysis" button that opens a modal dialog for configuring and triggering workflow parameters. This implementation focuses on the UI and data capture—the actual workflow execution logic will be implemented in a future iteration.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

- **src/lib/dashboard/types.ts** - Contains the `Competitor` interface; needs to be extended with `googleAdvertiserId` field and workflow parameter types
- **src/lib/dashboard/data.ts** - Contains `mockCompetitors` array; needs to add `googleAdvertiserId` field to all competitor entries
- **src/components/dashboard/CompetitorsTable.tsx** - Existing competitors table component; needs to add Google Advertiser ID column and Actions column with "New Analysis" button
- **src/app/dashboard/competitors/page.tsx** - Competitors page component; may need updates for state management or additional functionality
- **src/components/ui/table.tsx** - Existing shadcn/ui Table component (already installed)
- **src/components/ui/button.tsx** - Existing shadcn/ui Button component (already installed)
- **src/components/ui/input.tsx** - Existing shadcn/ui Input component (already installed)

### New Files to Create

- **src/components/ui/dialog.tsx** - shadcn/ui Dialog component for workflow trigger modal (needs installation)
- **src/components/ui/form.tsx** - shadcn/ui Form component for workflow parameter form (needs installation)
- **src/components/ui/label.tsx** - shadcn/ui Label component for form fields (needs installation)
- **src/components/dashboard/WorkflowTriggerDialog.tsx** - Modal dialog component for configuring and triggering workflow with form for parameters (Competitor Name, Website, Google Advertiser ID)
- **src/lib/dashboard/workflow.ts** - Workflow-related types and utilities including `WorkflowParameters` interface and validation functions

### Database/Schema Files (if applicable)

- **Note**: The current codebase appears to use mock data without a database layer. If database integration exists, migration files would be needed. For now, we'll focus on the TypeScript types and mock data updates. Database migration can be added when the backend is implemented.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Install Required shadcn/ui Components

- Run `npx shadcn@latest add dialog` to install the Dialog component for modal functionality
- Run `npx shadcn@latest add form` to install the Form component for structured form handling with validation
- Run `npx shadcn@latest add label` to install the Label component for accessible form labels
- Verify all components are successfully added to `src/components/ui/`
- Check that dependencies like `react-hook-form` and `@hookform/resolvers` are installed (form component should install these)

### 2. Update TypeScript Type Definitions

- Open `src/lib/dashboard/types.ts`
- Add `googleAdvertiserId: string` field to the `Competitor` interface
- Update JSDoc comments for the `Competitor` interface to document the new field
- Add validation type for Google Advertiser ID format (e.g., regex pattern for validation)
- Export updated types

### 3. Create Workflow Type Definitions

- Create `src/lib/dashboard/workflow.ts` with the following:
  - `WorkflowParameters` interface with fields:
    - `competitorName: string` (required)
    - `website: string` (required, URL format)
    - `googleAdvertiserId: string` (required, validated format)
  - `WorkflowTriggerResult` interface for capturing the result of workflow parameter submission:
    - `success: boolean`
    - `message: string`
    - `parameters?: WorkflowParameters`
    - `timestamp: string` (ISO date string)
  - Helper function `validateGoogleAdvertiserId(id: string): boolean` to validate the format of Google Advertiser ID
  - Helper function `createWorkflowParameters(competitor: Competitor): WorkflowParameters` to create workflow parameters from a competitor object
- Add JSDoc comments explaining expected formats and validation rules
- Export all types and functions

### 4. Update Mock Data with Google Advertiser ID

- Open `src/lib/dashboard/data.ts`
- Add `googleAdvertiserId` field to all entries in the `mockCompetitors` array
- Use realistic Google Advertiser ID format (e.g., "AR-1234567890", "AR-9876543210")
- Ensure IDs are unique and follow a consistent format pattern
- Vary the format slightly to test validation (some valid, some edge cases)

### 5. Create Workflow Trigger Dialog Component

- Create `src/components/dashboard/WorkflowTriggerDialog.tsx`:
  - Accept props: `competitor: Competitor | null`, `open: boolean`, `onOpenChange: (open: boolean) => void`, `onSubmit: (params: WorkflowParameters) => void`
  - Use shadcn/ui Dialog component for modal structure
  - Implement form using shadcn/ui Form component with react-hook-form
  - Add form fields for:
    - Competitor Name (Input, pre-filled, read-only or disabled)
    - Website (Input, pre-filled, read-only or disabled)
    - Google Advertiser ID (Input, pre-filled, read-only or disabled)
    - Option to add configurable parameters in future (placeholder section)
  - Add "Cancel" button to close dialog without action
  - Add "Execute Workflow" button (primary action) to submit parameters
  - Implement form validation using zod schema:
    - Competitor Name: required, non-empty string
    - Website: required, valid URL format
    - Google Advertiser ID: required, valid format using `validateGoogleAdvertiserId`
  - Display validation error messages inline with form fields
  - Add loading state for "Execute Workflow" button (for future async workflow execution)
  - On submit, call `onSubmit` callback with validated parameters and close dialog
  - Add proper TypeScript types for all props, state, and form data
  - Include accessible ARIA labels and semantic HTML

### 6. Update CompetitorsTable Component

- Open `src/components/dashboard/CompetitorsTable.tsx`
- Add new column "Google Advertiser ID" between "Domain" and "Status" columns
- Add new column "Actions" as the last column
- In the "Google Advertiser ID" column:
  - Display the `googleAdvertiserId` value
  - Add formatting or truncation if IDs are too long
  - Consider adding a copy-to-clipboard button for convenience
- In the "Actions" column:
  - Add "New Analysis" button (or icon button with tooltip for space efficiency)
  - Use lucide-react icon (e.g., `Play`, `Zap`, or `Activity`)
  - Button should be styled as a secondary or outline variant
  - On click, open the WorkflowTriggerDialog with the selected competitor data
- Add state management for dialog:
  - `selectedCompetitor: Competitor | null` to track which competitor's workflow is being triggered
  - `dialogOpen: boolean` to control dialog visibility
- Import and render `WorkflowTriggerDialog` component
- Pass appropriate props to dialog (competitor, open state, handlers)
- Implement `handleTriggerWorkflow` function to handle dialog submission:
  - Log workflow parameters to console (for now, until backend is ready)
  - Show success toast/notification (consider adding toast component)
  - Store parameters temporarily in component state or localStorage for future reference
- Update table headers to include "Google Advertiser ID" and "Actions"
- Ensure table remains sortable and filterable with new column
- Update TypeScript types for table columns and handlers

### 7. Add Form Validation and Error Handling

- In `WorkflowTriggerDialog.tsx`:
  - Create zod schema for `WorkflowParameters`:
    - `competitorName`: `z.string().min(1, "Competitor name is required")`
    - `website`: `z.string().url("Must be a valid URL")`
    - `googleAdvertiserId`: `z.string().refine(validateGoogleAdvertiserId, "Invalid Google Advertiser ID format")`
  - Integrate schema with react-hook-form using `@hookform/resolvers/zod`
  - Display field-level error messages using form error state
  - Prevent form submission if validation fails
  - Add helpful error messages that guide users on correct format
- In `src/lib/dashboard/workflow.ts`:
  - Implement robust `validateGoogleAdvertiserId` function:
    - Check for proper format (e.g., "AR-" prefix followed by 10 digits)
    - Return detailed error message if validation fails
    - Handle edge cases (empty string, null, undefined)
  - Add unit test examples in comments for validation edge cases

### 8. Add Actions Column Styling and UX Polish

- In `CompetitorsTable.tsx`:
  - Style the "Actions" column with appropriate width (fixed, not too wide)
  - Center-align action buttons within the column
  - Add hover effects to "New Analysis" button
  - Consider using tooltip to explain what "New Analysis" does
  - Add disabled state for "New Analysis" button if Google Advertiser ID is missing or invalid
  - Ensure button is keyboard accessible (tab navigation, enter to trigger)
  - Add proper ARIA labels for screen readers
  - Test responsive behavior on mobile (consider icon-only button on small screens)

### 9. Implement Workflow Parameter Storage

- Create a simple mechanism to store workflow trigger attempts (for future backend integration):
  - In `CompetitorsTable.tsx` or a dedicated hook:
    - Create `workflowHistory` state array to store `WorkflowTriggerResult[]`
    - On workflow submission, create a `WorkflowTriggerResult` object with:
      - `success: true` (for now, since we're not executing)
      - `message: "Workflow parameters captured successfully"`
      - `parameters: <submitted parameters>`
      - `timestamp: new Date().toISOString()`
    - Append to `workflowHistory` array
    - Optionally persist to localStorage with key like `workflow_trigger_history`
  - Add console logging to show captured parameters:
    - Log competitor name, website, and Google Advertiser ID
    - Log timestamp of trigger
    - Log full parameters object for debugging
  - Add optional success toast/notification after successful parameter capture
  - This provides a foundation for future backend integration

### 10. Create Competitor Form Component (Future Enhancement Placeholder)

- While not required for this chore, document where competitor creation/editing would happen:
  - Create placeholder comments in relevant files indicating where "Add Competitor" functionality would be added
  - Document in code comments that Google Advertiser ID field should be included in competitor creation form
  - Add TODO comments for form validation when creating/editing competitors
  - This helps future developers know where to add this functionality
- Optionally, create a simple "Add Competitor" button in the UI (non-functional) with a TODO comment

### 11. Update Table Sorting and Filtering

- In `CompetitorsTable.tsx`:
  - Add Google Advertiser ID to sortable columns
  - Update sorting logic to handle the new column
  - Consider adding a filter/search for Google Advertiser ID if useful
  - Ensure the "Actions" column is not sortable
  - Test that sorting works correctly with the new column
  - Verify pagination updates correctly when new column is sorted

### 12. Add TypeScript Strict Type Checking

- Review all modified files for proper type annotations:
  - `src/lib/dashboard/types.ts`: Ensure `Competitor` interface is properly exported with all fields typed
  - `src/lib/dashboard/workflow.ts`: Ensure all functions have explicit return types and parameter types
  - `src/components/dashboard/WorkflowTriggerDialog.tsx`: Add proper prop types interface, form data types, and handler types
  - `src/components/dashboard/CompetitorsTable.tsx`: Update prop types to include new columns and handlers
- Run `npx tsc --noEmit` to check for type errors
- Fix any implicit `any` types
- Ensure event handlers have proper type annotations (e.g., `React.MouseEvent<HTMLButtonElement>`)
- Add generic type parameters where appropriate (e.g., form types)

### 13. Styling and Visual Consistency

- Ensure all new UI elements match the existing design system:
  - Dialog should use consistent padding, borders, and shadows
  - Form fields should match existing input styling
  - Buttons should use consistent color scheme (primary for "Execute Workflow", ghost/outline for "Cancel")
  - "New Analysis" button in table should be visually distinct but not overwhelming
  - Add proper spacing between form fields
  - Ensure dialog is responsive on mobile (full-screen or adjusted width)
- Test color contrast for accessibility (WCAG AA compliance)
- Add smooth transitions for dialog open/close
- Ensure loading states are visually clear (spinner, disabled state, etc.)

### 14. Documentation and Code Comments

- Add JSDoc comments to all new components and functions:
  - Document component props with description and types
  - Document function parameters and return values
  - Explain validation logic and expected formats
  - Add examples for complex types or validation rules
- Add inline comments explaining complex logic:
  - Form validation schemas
  - Workflow parameter creation logic
  - State management for dialog
- Update README.md or create a separate WORKFLOWS.md document explaining:
  - How to trigger a workflow from the UI
  - What parameters are captured
  - Where workflow execution will be implemented (future)
  - Google Advertiser ID format requirements

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `npx tsc --noEmit` - Verify TypeScript compilation with no errors, ensuring all new types are properly defined
- `pnpm build` - Build the Next.js application to ensure no build errors and tree-shaking works correctly
- `pnpm lint` - Run ESLint to check code quality and catch potential issues
- `pnpm dev` - Start development server and manually verify:
  - Navigate to `/dashboard/competitors` page
  - Verify new "Google Advertiser ID" column displays correctly in table
  - Verify new "Actions" column appears with "New Analysis" button on each row
  - Click "New Analysis" button and verify dialog opens
  - Verify dialog pre-fills competitor name, website, and Google Advertiser ID
  - Test form validation by clearing fields or entering invalid data
  - Verify validation error messages appear correctly
  - Submit valid form and verify parameters are logged to console
  - Verify dialog closes after successful submission
  - Click "Cancel" button and verify dialog closes without submission
  - Test table sorting with new "Google Advertiser ID" column
  - Verify table filtering and pagination still work correctly
  - Test responsive behavior on mobile viewport (dialog and table)
  - Check browser console for any errors or warnings
  - Verify no TypeScript errors in IDE
  - Test keyboard navigation (tab through form, enter to submit, escape to close)
  - Test with screen reader to verify accessibility

## Notes

- **Database Integration**: This implementation focuses on UI and data capture. When a backend is ready, the workflow parameter storage mechanism can be connected to an API endpoint to trigger actual workflow execution.

- **Google Advertiser ID Format**: The validation should accept a format like "AR-1234567890" (prefix "AR-" followed by 10 digits). This can be adjusted based on actual Google Ads API requirements. Document the expected format clearly in code comments and validation messages.

- **Workflow Execution Placeholder**: The "Execute Workflow" button currently only captures parameters. Future implementation will:
  - Send parameters to a backend API endpoint
  - Show loading state during API call
  - Handle success/error responses
  - Display appropriate notifications to user
  - Possibly redirect to a workflow status page

- **Form Extensibility**: The workflow parameter form is designed to be extensible. Additional configurable parameters can be added in the future without major refactoring. Consider adding a "Advanced Options" collapsible section in the dialog for future parameters.

- **Testing Strategy**: While automated tests are not part of this chore, consider writing test cases for:
  - `validateGoogleAdvertiserId` function (unit test)
  - Form validation schema (unit test)
  - WorkflowTriggerDialog component (component test)
  - CompetitorsTable with workflow trigger functionality (integration test)

- **Accessibility**: Ensure the dialog and form are fully accessible:
  - Proper ARIA labels and roles
  - Keyboard navigation support
  - Focus management (focus trap in dialog, return focus on close)
  - Screen reader announcements for validation errors
  - Sufficient color contrast for all text

- **Performance Considerations**: The table already implements pagination, which should help with performance. Ensure the addition of the "Actions" column doesn't impact rendering performance, especially with large datasets. Consider memoization if necessary.

- **Future Enhancements**:
  - Add ability to edit Google Advertiser ID inline in the table
  - Add bulk workflow trigger (select multiple competitors and trigger workflow for all)
  - Add workflow execution history view
  - Add workflow status tracking and notifications
  - Integrate with actual Google Ads API for validation
  - Add competitor creation/edit forms with Google Advertiser ID field
  - Implement database migrations when backend is added
