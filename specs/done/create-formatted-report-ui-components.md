# Chore: Create Well-Formatted UI Components for Report Display

## Chore Description
The current report detail page at `/dashboard/reports/[id]/page.tsx` displays raw JSON data for analysis results, which is difficult to read and not user-friendly (as shown in the provided screenshot). This chore involves creating properly formatted, well-designed UI components using shadcn components to display:

1. **Component Analysis Results** - Display aspect insights with patterns, strengths, and relevance in a structured format
2. **Bulk Analysis Results** - Display patterns, themes, strategy evolution, recommendations in readable cards
3. **Landing Page Analysis Results** - Display promotions, value propositions, products, social proof, CTAs
4. **General Analysis Results** - Parse and format any JSON results into human-readable sections

The goal is to replace the raw JSON `<pre>` tags with beautiful, structured UI components that make the analysis insights easy to read and understand at a glance.

## Relevant Files
Use these files to resolve the chore:

**Files to modify:**
- `src/app/dashboard/reports/[id]/page.tsx` (line 100-138) - Replace the `formatResults` function and JSX rendering of results with type-aware rendering components
  - Currently shows raw JSON in `<pre>` tags (lines 123-126)
  - Need to add type detection based on `report.analysisType`
  - Need to render appropriate component based on analysis type

**Type definitions (reference only):**
- `src/lib/dashboard/types.ts` (lines 75-141) - Contains type definitions for:
  - `BulkAnalysisResult` - patterns, themes, strategyEvolution, recommendations, keyInsights, metrics
  - `ComponentAnalysisResult` - aspect, patterns (with name, description, frequency, examples), insights, recommendations
  - `LandingPageAnalysisResult` - promotions, valueProposition, products, socialProof, callsToAction, contactInfo
  - `AnalysisResults` - Union type of all result types

**Available shadcn components** (in `src/components/ui/`):
- `accordion.tsx` - For collapsible sections
- `card.tsx` - For content containers
- `badge.tsx` - For tags and labels
- `separator.tsx` - For visual separation
- `progress.tsx` - For frequency/score indicators
- `scroll-area.tsx` - For scrollable content

### New Files

**New component files to create:**

1. `src/components/dashboard/reports/ComponentAnalysisResults.tsx` - Display component analysis results with:
   - Aspect header with badge
   - Patterns displayed as cards with strength indicators
   - Insights as a formatted list with icons
   - Recommendations as actionable items
   - Examples displayed in collapsible accordions

2. `src/components/dashboard/reports/BulkAnalysisResults.tsx` - Display bulk analysis results with:
   - Patterns section with frequency indicators
   - Themes displayed as cards with ad counts
   - Strategy evolution timeline (if present)
   - Recommendations as formatted list
   - Key insights highlighted
   - Metrics summary card

3. `src/components/dashboard/reports/LandingPageAnalysisResults.tsx` - Display landing page analysis with:
   - Promotions as cards with discount badges
   - Value proposition prominently displayed
   - Products grid/list
   - Social proof section (testimonials, certifications)
   - CTAs with type badges
   - Contact information card

4. `src/components/dashboard/reports/ResultsRenderer.tsx` - Smart renderer component that:
   - Detects the analysis type from report
   - Type-guards and validates the results structure
   - Renders the appropriate specialized component
   - Falls back to formatted JSON for unknown types

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create ComponentAnalysisResults component
Create `src/components/dashboard/reports/ComponentAnalysisResults.tsx`:
- Accept `results: ComponentAnalysisResult` as prop
- Display aspect as a prominent header with Badge showing the aspect type (hook, cta, problem-solution, etc.)
- Render patterns section:
  - Each pattern as a Card with name and description
  - Show frequency as a progress indicator or badge
  - Display strength ("high", "medium", "low") with color-coded badges
  - Show relevance as descriptive text
  - Include examples in an Accordion (collapsed by default)
- Render insights section:
  - Map through the `insights` array
  - Display each as a list item with an icon (e.g., Lightbulb icon from lucide-react)
  - Use proper spacing and typography
- Render recommendations section:
  - Map through the `recommendations` array
  - Display each with a checkmark or target icon
  - Use Card or highlighted box for emphasis
- Use responsive grid layout (1 column mobile, 2-3 columns desktop)

### Step 2: Create BulkAnalysisResults component
Create `src/components/dashboard/reports/BulkAnalysisResults.tsx`:
- Accept `results: BulkAnalysisResult` as prop
- Display metrics summary at the top (if present):
  - Show `totalAdsAnalyzed`, `dateRange`, `regionsAnalyzed` as overview cards
  - Use Badge components for regions
- Render patterns section:
  - Each pattern as a Card with name and description
  - Display frequency as a numeric badge or progress indicator
  - Show examples in an Accordion or expandable section
- Render themes section:
  - Each theme as a Card with name and description
  - Display `adsCount` prominently with a badge
  - Use grid layout for multiple themes
- Render strategy evolution (if present):
  - Display description at the top
  - Timeline items for each period with changes listed
  - Use visual indicators (icons or lines) to show progression
- Render recommendations:
  - Display as a numbered or bulleted list with icons
  - Use highlighted Card for emphasis
- Render key insights:
  - Display prominently at the top or in a highlighted section
  - Each insight as a list item with icon
  - Use larger font or different background for emphasis

### Step 3: Create LandingPageAnalysisResults component
Create `src/components/dashboard/reports/LandingPageAnalysisResults.tsx`:
- Accept `results: LandingPageAnalysisResult` as prop
- Display promotions section (if present):
  - Each promotion as a Card
  - Show title, description, discount as Badge
  - Display validUntil date with calendar icon
  - Show promo code prominently (if present)
- Display value proposition prominently:
  - Headline as large text
  - Subheadline below (if present)
  - Unique selling points as a bulleted list with icons
  - Guarantees with shield or checkmark icons (if present)
- Display products section (if present):
  - Grid of product cards
  - Each card shows name, description, price, category
  - Badge for "New" products
  - Responsive grid (1 column mobile, 2-3 columns desktop)
- Display social proof section (if present):
  - Testimonials as cards with author and content
  - Star ratings (if present)
  - Customer count prominently displayed
  - Trusted by logos as a horizontal scroll or grid
  - Certifications with badges
- Display calls to action:
  - Each CTA as a button or card
  - Color-code by type (primary, secondary, trial, demo, contact)
  - Show URL if present
- Display contact info (if present):
  - Card with email, phone, address, support hours
  - Use appropriate icons for each field

### Step 4: Create ResultsRenderer component
Create `src/components/dashboard/reports/ResultsRenderer.tsx`:
- Accept props: `results: AnalysisResults`, `analysisType: string`
- Implement type detection logic:
  - Check `analysisType` prop: 'component-specific', 'bulk-ads', 'landing-page-full'
  - Type guard functions to validate result structure
  - Handle cases where results might be string (parse JSON)
- Render appropriate component based on type:
  - If `analysisType === 'component-specific'`, render `<ComponentAnalysisResults />`
  - If `analysisType === 'bulk-ads'`, render `<BulkAnalysisResults />`
  - If `analysisType === 'landing-page-full'`, render `<LandingPageAnalysisResults />`
  - Otherwise, render formatted JSON as fallback (current `formatResults` logic)
- Export the component as default
- Include proper TypeScript types and error handling

### Step 5: Update report detail page to use ResultsRenderer
Modify `src/app/dashboard/reports/[id]/page.tsx`:
- Import the new `ResultsRenderer` component
- Replace the results rendering section (lines 238-256):
  - Remove the current `formatResults` function call
  - Replace with: `<ResultsRenderer results={report.results} analysisType={report.analysisType || ''} />`
- Keep the `formatResults` function for now (it's used for metadata rendering)
- Ensure proper null/undefined checks before rendering

### Step 6: Add icons and visual enhancements
Throughout all component files:
- Import relevant icons from `lucide-react`:
  - `Lightbulb` for insights
  - `Target` or `CheckCircle` for recommendations
  - `TrendingUp` for patterns
  - `Users` for themes/audience
  - `Shield` for guarantees
  - `Star` for ratings
  - `Mail`, `Phone`, `MapPin`, `Clock` for contact info
  - `Tag` for discounts/promotions
  - `Package` for products
- Use consistent spacing with Tailwind classes
- Implement proper responsive design (mobile-first)
- Add hover effects on interactive elements
- Use semantic color coding (success, warning, info badges)

### Step 7: Handle edge cases and validation
In all components:
- Add proper null/undefined checks for optional fields
- Handle empty arrays gracefully (show "No items" messages)
- Validate data structure before rendering
- Add fallback UI for missing or malformed data
- Log errors to console for debugging
- Use TypeScript optional chaining (`?.`) throughout

### Step 8: Test component rendering
Manual testing steps:
- Start the development server with `pnpm dev`
- Navigate to `/dashboard/reports`
- Click on a report to view its detail page
- Verify that analysis results are displayed in formatted UI (not raw JSON)
- Test different report types: Component Analysis, Bulk Analysis, Landing Page Analysis
- Verify responsive design on mobile and desktop widths
- Check that all sections expand/collapse correctly (accordions)
- Verify icons display correctly
- Test with reports that have missing optional fields

### Step 9: Run validation commands
Execute validation commands to ensure no regressions:
- Run TypeScript type checking
- Run ESLint
- Build the application
- Manual testing of report pages

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type check all TypeScript files to ensure no type errors
- `pnpm run lint` - Run ESLint to ensure code quality and catch any issues
- `pnpm run build` - Build the Next.js application to ensure no build errors
- Navigate to `http://localhost:3000/dashboard/reports` and click on each report type - Verify formatted UI displays correctly
- Verify no raw JSON is displayed (except in metadata section if needed)
- Verify all accordions/collapsible sections work correctly
- Verify responsive design works on mobile viewport (DevTools)

## Notes
- The image shows a Component Analysis report with aspect "hook" and insights as JSON array - this should be the primary focus
- Each insight object in Component Analysis has: `insight`, `strength`, `relevance` fields
- Use Accordion component for expandable sections (examples, detailed patterns)
- Use Progress component or Badge with color variants for strength indicators (high=green, medium=yellow, low=gray)
- Keep the existing Card layout structure for consistency with the rest of the dashboard
- The `formatResults` function can remain as a fallback for unknown result types or metadata
- Consider using Separator components to visually divide sections
- Use consistent typography: h3 for section titles, h4 for subsection titles, body text for content
- Implement proper loading states (Skeleton) if any async operations are added
- Follow the existing design patterns from `src/app/dashboard/competitors/[id]/page.tsx`
- All data comes from dev.db database via the existing `/api/reports/[id]` endpoint
- The `report.results` field contains the analysis results as a JSON object/string
- Type the components strictly to catch errors at compile time
