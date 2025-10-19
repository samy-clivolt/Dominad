# Chore: Implement AdAnalysisPanel UI for Advanced Ad Analysis

## Chore Description
Update the AdAnalysisPanel component to display the new analysis types (Bulk Analysis, Component Analysis, Landing Page Analysis) instead of the old types (Full Scan, Keyword Analysis, Creative Analysis, Strategy Review). The UI needs to support:

1. **Analysis Type Selection**: Three new analysis types with conditional form fields based on selection
2. **Bulk Analysis**: Filters for region, impressions, date range, activity length
3. **Component Analysis**: Aspect selector (hook, CTA, messaging, etc.) and ad selection
4. **Landing Page Analysis**: Landing page URL selector from available ads

The backend schema and types are already in place (reports table, AnalysisType, ComponentAnalysisAspect), but the UI hasn't been updated to use them.

## Relevant Files
Use these files to resolve the chore:

### Files to Modify

- **src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx** (lines 1-229)
  - Currently displays old analysis types (full-scan, keyword-analysis, creative-analysis, strategy-review)
  - Needs complete rewrite of dialog content to support three new analysis types
  - Need to add state management for filters, aspects, ad selection, landing page URL
  - Need conditional rendering based on selected analysis type
  - Need to integrate with new API endpoint POST /api/analyze-ads

- **src/lib/dashboard/types.ts** (already updated)
  - Contains new types: AnalysisType, ComponentAnalysisAspect, AdFilterOptions, AnalysisRequest
  - These types are already defined and ready to use

- **src/components/ui/multi-select.tsx** (if exists, otherwise create)
  - Need multi-select component for region selection and ad selection
  - Check if this component exists in shadcn/ui components

### New Files

- **src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx**
  - Separate form component for bulk analysis filters
  - Inputs: region multi-select, impressions min/max, date range, activity length slider
  - Exports form state and validation

- **src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx**
  - Separate form component for component analysis
  - Inputs: aspect selector (radio group), ad multi-select with checkboxes
  - Fetches ads from API to populate selection

- **src/components/dashboard/competitor-detail/LandingPageAnalysisForm.tsx**
  - Separate form component for landing page analysis
  - Fetches ads with landing page URLs and displays as selectable cards
  - Shows preview of landing page URL and related ad count

## Step by Step Tasks

### 1. Check for Multi-Select Component
- Check if `src/components/ui/multi-select.tsx` exists
- If not, install it using `npx shadcn@latest add multi-select` or create custom multi-select
- Verify multi-select works with controlled state

### 2. Create BulkAnalysisForm Component
- Create `src/components/dashboard/competitor-detail/BulkAnalysisForm.tsx`
- Add imports: useState, Label, Input, Select, multi-select (for regions)
- Add state for: regions (string[]), impressionsMin (number), impressionsMax (number), dateRangeStart (string), dateRangeEnd (string), activityLengthDays (number)
- Create form UI with labels and inputs for all filter options
- Add region multi-select with common country codes (US, UK, CA, FR, DE, etc.)
- Add impressions range inputs (min/max number inputs)
- Add date range inputs (two date inputs: start and end)
- Add activity length slider (0-365 days)
- Export component with onFiltersChange callback prop

### 3. Create ComponentAnalysisForm Component
- Create `src/components/dashboard/competitor-detail/ComponentAnalysisForm.tsx`
- Add imports: useState, useEffect, Label, RadioGroup, Checkbox, Badge, Skeleton
- Add state for: selectedAspect (ComponentAnalysisAspect), selectedAdIds (string[]), ads (Ad[]), loading (boolean)
- Fetch ads from GET /api/ads?competitorId={competitorId} in useEffect
- Create aspect selector using RadioGroup with all 6 aspects: hook, cta, problem-solution, social-proof, visual-elements, messaging
- Add descriptions for each aspect option
- Display ads in a scrollable list with checkboxes for selection
- Show ad title, platform, detected date, and thumbnail for each ad
- Add "Select All" / "Deselect All" buttons
- Export component with onAspectChange and onAdSelectionChange callback props

### 4. Create LandingPageAnalysisForm Component
- Create `src/components/dashboard/competitor-detail/LandingPageAnalysisForm.tsx`
- Add imports: useState, useEffect, Label, Card, Badge, Skeleton, ExternalLink icon
- Add state for: selectedLandingPageUrl (string), adsWithLandingPages (Ad[]), loading (boolean)
- Fetch ads with landing page URLs from GET /api/ads?competitorId={competitorId} in useEffect
- Filter ads to only show those with clickThroughUrl or variations with clickThroughUrl
- Group ads by unique landing page URL
- Display each landing page URL as a selectable card with:
  - Landing page URL (truncated with tooltip)
  - Number of ads pointing to this URL
  - External link icon to open URL in new tab
  - Radio button for selection
- Add loading skeleton while fetching
- Show message if no ads with landing pages found
- Export component with onLandingPageChange callback prop

### 5. Update AdAnalysisPanel Component
- Open `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`
- Replace imports: remove AnalysisTaskType, add AnalysisType, ComponentAnalysisAspect, AdFilterOptions, AnalysisRequest
- Import the three new form components: BulkAnalysisForm, ComponentAnalysisForm, LandingPageAnalysisForm
- Update state management:
  - Change analysisType from AnalysisTaskType to AnalysisType
  - Replace dateStart, dateEnd, keywords with filters: AdFilterOptions, aspects: ComponentAnalysisAspect[], adIds: string[], landingPageUrl: string
  - Add loading state for analysis submission
  - Add error state for API errors
- Update analysis type selector (lines 117-127):
  - Replace old values with new: 'bulk-ads', 'component-specific', 'landing-page-full'
  - Update labels: 'Bulk Analysis', 'Component Analysis', 'Landing Page Analysis'
- Replace form content (lines 130-160) with conditional rendering:
  - If analysisType === 'bulk-ads': render BulkAnalysisForm component
  - If analysisType === 'component-specific': render ComponentAnalysisForm component
  - If analysisType === 'landing-page-full': render LandingPageAnalysisForm component
- Update handleSubmit function:
  - Build AnalysisRequest object with competitorId, competitorName, analysisType, filters, aspects, adIds, landingPageUrl
  - Make POST request to /api/analyze-ads with AnalysisRequest body
  - Handle loading state during API call
  - Handle success: show toast with report ID, close dialog, refresh reports list
  - Handle error: show toast with error message, keep dialog open
- Update "Scan Parameters Info" accordion section (lines 201-221):
  - Replace old analysis type descriptions with new ones
  - Bulk Analysis: "Analyze multiple ads together to identify patterns, themes, and strategic evolution. Apply filters to focus on specific segments."
  - Component Analysis: "Deep dive into specific creative aspects like hooks, CTAs, messaging, or social proof. Select ads and aspect to analyze."
  - Landing Page Analysis: "Analyze landing page alignment with ad creative. Evaluates message cohesion, value proposition, and conversion optimization."

### 6. Add Toast Notifications
- Ensure sonner (toast library) is imported in AdAnalysisPanel
- Add success toast after successful analysis: "Analysis started successfully! View in Reports."
- Add error toast for API failures: "Failed to start analysis: {error message}"
- Add info toast while analysis is running: "Analyzing {X} ads..."

### 7. Test Each Analysis Type
- Start dev server: pnpm dev
- Navigate to a competitor detail page
- Test Bulk Analysis:
  - Select "Bulk Analysis" type
  - Choose regions (US, UK)
  - Set impressions range (1000-10000)
  - Set date range (last 30 days)
  - Set activity length (7 days minimum)
  - Click "Start Analysis"
  - Verify form submits and shows success message
- Test Component Analysis:
  - Select "Component Analysis" type
  - Select aspect "hook"
  - Select 3-5 ads from the list
  - Click "Start Analysis"
  - Verify form submits with correct data
- Test Landing Page Analysis:
  - Select "Landing Page Analysis" type
  - Choose a landing page URL from the list
  - Click "Start Analysis"
  - Verify form submits with landing page URL

### 8. Validation
- Run TypeScript validation: pnpm tsc --noEmit
- Ensure all new components have proper TypeScript types
- Ensure no linting errors: pnpm lint
- Test all three analysis types in the browser
- Verify dialog opens and closes correctly
- Verify conditional rendering works for each analysis type
- Verify form validation prevents submission with invalid data

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - TypeScript compilation check with zero errors
- `pnpm lint` - ESLint check with zero errors
- `pnpm dev` - Start development server and manually test all three analysis types
- Manual test checklist:
  1. Open AdAnalysisPanel dialog
  2. Select "Bulk Analysis" and verify BulkAnalysisForm renders
  3. Select "Component Analysis" and verify ComponentAnalysisForm renders
  4. Select "Landing Page Analysis" and verify LandingPageAnalysisForm renders
  5. Fill out each form completely and submit
  6. Verify no console errors
  7. Verify old analysis types (Full Scan, etc.) are completely removed

## Notes

### UI/UX Considerations
- Each form should have clear labels and helper text
- Use skeleton loaders while fetching ads for component and landing page forms
- Add validation messages for required fields
- Disable submit button if required fields are empty
- Show ad count badge next to each analysis type option
- Use consistent spacing and styling with existing UI components

### Form State Management
- Each sub-form component manages its own state
- Parent AdAnalysisPanel receives state via callback props
- On submit, AdAnalysisPanel aggregates all state into AnalysisRequest object

### API Integration
- The POST /api/analyze-ads endpoint is not yet implemented
- For now, just log the AnalysisRequest object to console
- Show mock success message after 1 second delay
- Once API is ready, replace mock with actual API call

### Multi-Select Component
- If shadcn multi-select doesn't exist, use a simple custom implementation with Popover + Checkbox
- Store selected values as string[] in state
- Display selected count in trigger button

### Accessibility
- All form inputs should have proper labels with htmlFor
- Use aria-labels for icon buttons
- Ensure keyboard navigation works for all interactive elements
- Use proper semantic HTML (form, fieldset, legend)

### Error Handling
- Validate form data before submission
- Show specific error messages for validation failures
- Handle API errors gracefully with user-friendly messages
- Don't close dialog on API error so user can retry