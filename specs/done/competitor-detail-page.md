# Chore: Create Competitor Detail Page Structure

## Chore Description
Build a comprehensive competitor detail page at `/dashboard/competitors/[id]` that displays detailed information about a specific competitor, their ad analytics, reports, and insights. The page should be structured with six main sections:

1. **Header** - Display core competitor information (name, website, status, Google Advertiser ID, niche, target countries/languages)
2. **Overview Cards** - Show key metrics in card format (total ads detected, last scan date, reports generated, analysis status)
3. **Ad Analysis Control Panel** - Enable users to trigger new AI analyses, view task status/history, and configure scan parameters
4. **Latest Reports** - Display AI-generated reports for this competitor with previews and quick access
5. **Ad Timeline** - Show chronological history of detected ads with filters and strategy analysis
6. **Insights Dashboard** - Present KPIs and trends (publishing frequency, message types, strategy evolution)

All components must use shadcn/ui components to maintain design consistency with the existing dashboard.

## Relevant Files
Use these files to resolve the chore:

### Existing Type Definitions
- **`src/lib/dashboard/types.ts`** - Contains `Competitor`, `Report`, and related type definitions that need to be extended with new types for ads, analysis tasks, insights, and metrics
- **`src/lib/dashboard/data.ts`** - Contains mock data for competitors and reports; needs mock data for ads, analysis tasks, and insights specific to individual competitors

### Existing Data Utilities
- **`src/lib/dashboard/workflow.ts`** - Contains workflow types and validation functions; will be used by the Ad Analysis Control Panel
- **`src/lib/dashboard/utils.ts`** - Contains utility functions for data manipulation; may need extensions for date formatting, filtering, and aggregations

### Existing UI Components
- **`src/components/ui/card.tsx`** - Will be used for Overview Cards and report previews
- **`src/components/ui/badge.tsx`** - Will be used for status indicators, tags, and labels
- **`src/components/ui/button.tsx`** - Will be used for action buttons throughout the page
- **`src/components/ui/table.tsx`** - Will be used for Ad Timeline and reports list
- **`src/components/ui/dialog.tsx`** - Will be used for the analysis trigger dialog
- **`src/components/ui/progress.tsx`** - Will be used for showing task progress
- **`src/components/ui/separator.tsx`** - Will be used for visual section separation
- **`src/components/ui/skeleton.tsx`** - Will be used for loading states
- **`src/components/ui/select.tsx`** - Will be used for filters and dropdowns
- **`src/components/ui/input.tsx`** - Will be used for search and filter inputs
- **`src/components/ui/accordion.tsx`** - May be used for collapsible sections
- **`src/components/ui/avatar.tsx`** - May be used for visual representation
- **`src/components/ui/tooltip.tsx`** - Will be used for additional information on hover

### Existing Dashboard Components
- **`src/components/dashboard/WorkflowTriggerDialog.tsx`** - Will be referenced/reused for the analysis trigger functionality
- **`src/components/dashboard/Sidebar.tsx`** - Navigation context for the detail page

### Router and Layout
- **`src/app/dashboard/layout.tsx`** - Parent layout that provides dashboard structure
- **`src/app/dashboard/competitors/page.tsx`** - List page that will link to detail pages

### New Files

#### Page Component
- **`src/app/dashboard/competitors/[id]/page.tsx`** - Main dynamic route page component that fetches competitor data and orchestrates all sections

#### Type Definitions
- **`src/lib/dashboard/types.ts`** (extend) - Add new types:
  - `Ad` - Advertisement data structure (id, title, description, platform, imageUrl, detectDate, status, etc.)
  - `AnalysisTask` - Analysis task tracking (id, competitorId, type, status, startDate, endDate, results, etc.)
  - `AdInsight` - Insights data structure (id, competitorId, metric, value, trend, period, etc.)
  - `ScanParameters` - Configuration for scans (dateRange, keywords, platforms, etc.)
  - `AnalysisTaskStatus` - Status enum ('pending' | 'running' | 'completed' | 'failed')
  - `AnalysisTaskType` - Task type enum ('full-scan' | 'keyword-analysis' | 'creative-analysis' | 'strategy-review')

#### Mock Data
- **`src/lib/dashboard/data.ts`** (extend) - Add mock data:
  - `mockAds` - Array of sample ads across competitors
  - `mockAnalysisTasks` - Array of sample analysis tasks
  - `mockAdInsights` - Array of sample insights/metrics
  - Helper function `getCompetitorById(id: string)`
  - Helper function `getAdsByCompetitorId(id: string)`
  - Helper function `getTasksByCompetitorId(id: string)`
  - Helper function `getInsightsByCompetitorId(id: string)`
  - Helper function `getReportsByCompetitorId(id: string)`

#### Section Components
- **`src/components/dashboard/competitor-detail/CompetitorHeader.tsx`** - Header section displaying core competitor info with status badge, edit button, and metadata
- **`src/components/dashboard/competitor-detail/OverviewCards.tsx`** - Grid of metric cards showing key statistics with icons and trend indicators
- **`src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`** - Control panel with trigger button, task list, and scan parameters form
- **`src/components/dashboard/competitor-detail/LatestReports.tsx`** - Reports section with cards showing report previews and quick actions
- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** - Timeline/gallery view of ads with filters (date, platform, type) and pagination
- **`src/components/dashboard/competitor-detail/InsightsDashboard.tsx`** - Dashboard with charts/metrics showing trends and KPIs using text-based representations

#### Utility Components
- **`src/components/dashboard/competitor-detail/AdCard.tsx`** - Reusable card component for displaying individual ad creative with metadata
- **`src/components/dashboard/competitor-detail/TaskStatusItem.tsx`** - List item component for displaying analysis task with status and progress
- **`src/components/dashboard/competitor-detail/MetricCard.tsx`** - Reusable card for displaying a single metric with value and trend
- **`src/components/dashboard/competitor-detail/ReportPreviewCard.tsx`** - Card component for report preview with key insights excerpt

#### Utilities
- **`src/lib/dashboard/utils.ts`** (extend) - Add utility functions:
  - `formatRelativeDate(date: string)` - Format dates as "2 days ago", "1 month ago", etc.
  - `getStatusColor(status: string)` - Map status to color variant
  - `calculateMetricTrend(current: number, previous: number)` - Calculate percentage change
  - `filterAdsByDateRange(ads: Ad[], startDate: string, endDate: string)`
  - `groupAdsByPlatform(ads: Ad[])`

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Extend Type Definitions
- Open `src/lib/dashboard/types.ts`
- Add `Ad` interface with properties: id, competitorId, title, description, platform, imageUrl, detectedDate, firstSeenDate, lastSeenDate, status, adType, targetKeywords
- Add `AnalysisTask` interface with properties: id, competitorId, type, status, parameters, startDate, endDate, progress, results, errorMessage
- Add `AdInsight` interface with properties: id, competitorId, metricName, value, previousValue, trend, period, category
- Add `ScanParameters` interface with properties: dateRangeStart, dateRangeEnd, keywords, platforms, adTypes
- Add type alias `AnalysisTaskStatus = 'pending' | 'running' | 'completed' | 'failed'`
- Add type alias `AnalysisTaskType = 'full-scan' | 'keyword-analysis' | 'creative-analysis' | 'strategy-review'`
- Add type alias `AdPlatform = 'Google Search' | 'Google Display' | 'YouTube' | 'Facebook' | 'Instagram' | 'LinkedIn'`
- Add type alias `AdStatus = 'Active' | 'Paused' | 'Removed'`
- Add type alias `TrendDirection = 'up' | 'down' | 'stable'`

### Step 2: Create Mock Data
- Open `src/lib/dashboard/data.ts`
- Create `mockAds` array with 30-50 sample ads distributed across different competitors (ids 1-5), varying platforms, dates, and statuses
- Create `mockAnalysisTasks` array with 10-15 sample tasks for competitors with various statuses and types
- Create `mockAdInsights` array with 20-30 sample insights covering different metrics (publication frequency, message types, budget estimates, etc.)
- Add helper function `getCompetitorById(id: string): Competitor | undefined` to find competitor by ID
- Add helper function `getAdsByCompetitorId(id: string): Ad[]` to filter ads by competitor
- Add helper function `getTasksByCompetitorId(id: string): AnalysisTask[]` to filter tasks by competitor
- Add helper function `getInsightsByCompetitorId(id: string): AdInsight[]` to filter insights by competitor
- Add helper function `getReportsByCompetitorId(id: string): Report[]` to filter reports by competitor (check if report name contains competitor name or add competitorId to Report type)
- Export all new data arrays and helper functions

### Step 3: Extend Utility Functions
- Open `src/lib/dashboard/utils.ts`
- Add `formatRelativeDate(date: string): string` function using date-fns style logic (e.g., "2 days ago", "3 weeks ago")
- Add `getStatusColor(status: string): string` function that returns Tailwind color classes based on status
- Add `calculateMetricTrend(current: number, previous: number): { percentage: number; direction: TrendDirection }` function
- Add `filterAdsByDateRange(ads: Ad[], startDate: string | null, endDate: string | null): Ad[]` function
- Add `groupAdsByPlatform(ads: Ad[]): Record<AdPlatform, Ad[]>` function
- Add `getTaskStatusIcon(status: AnalysisTaskStatus): string` function returning lucide-react icon names
- Export all new utility functions

### Step 4: Create Utility Components
- Create `src/components/dashboard/competitor-detail/MetricCard.tsx` as a client component that accepts props: title, value, icon (lucide-react), trend (optional), description (optional), using Card, CardHeader, CardTitle, CardContent from shadcn
- Create `src/components/dashboard/competitor-detail/TaskStatusItem.tsx` as a client component displaying task with Badge for status, Progress bar if running, timestamp, and error message if failed
- Create `src/components/dashboard/competitor-detail/AdCard.tsx` as a client component displaying ad thumbnail (or placeholder), title, platform badge, date detected, status badge, and click handler for details
- Create `src/components/dashboard/competitor-detail/ReportPreviewCard.tsx` as a client component showing report name, type badge, date, preview of insights (first 2-3 bullet points), and "View Full Report" button

### Step 5: Build Header Section Component
- Create `src/components/dashboard/competitor-detail/CompetitorHeader.tsx` as a client component
- Accept `competitor: Competitor` as prop
- Display competitor name as h1 with large font size
- Show website as a clickable link with external link icon
- Display status using Badge component with appropriate color variant
- Show Google Advertiser ID with a copy-to-clipboard button
- Display niche and industry with subtle styling
- Show target countries as flag emojis or country codes with Badge components
- Show target languages with Badge components
- Include an "Edit Competitor" button that could open the edit dialog (use existing CompetitorFormDialog pattern)
- Use Separator component to create visual boundary at bottom

### Step 6: Build Overview Cards Component
- Create `src/components/dashboard/competitor-detail/OverviewCards.tsx` as a client component
- Accept props: `competitorId: string`
- Use the helper functions to get ads, tasks, and reports for this competitor
- Calculate metrics: total ads count, last scan date (most recent task end date), reports count, latest task status
- Render a responsive grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-4) with 4 MetricCard components
- Card 1: "Total Ads Detected" with TrendingUp icon and count
- Card 2: "Last Scan" with Clock icon and relative date
- Card 3: "Reports Generated" with FileText icon and count
- Card 4: "Analysis Status" with Activity icon and status badge/text
- Add subtle hover effects and proper spacing

### Step 7: Build Ad Analysis Control Panel Component
- Create `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx` as a client component
- Accept props: `competitor: Competitor`, `tasks: AnalysisTask[]`
- Create state for dialog open/close
- Display section heading "Ad Analysis Control Panel"
- Show a "New Analysis" button with Sparkles icon that opens a dialog
- Create an Accordion component with two sections:
  - "Active & Recent Tasks" - List of tasks filtered by status (running, completed in last 30 days) using TaskStatusItem
  - "Scan Parameters" - Form with Select inputs for analysis type, date range picker (using Input with type="date"), keywords Input, platform multi-select using existing pattern from competitors table
- In dialog, use WorkflowTriggerDialog pattern but customize for analysis parameters (type selection, date range, keywords, platforms)
- Handle dialog submit to create new mock task and show toast success message
- Display task history in reverse chronological order

### Step 8: Build Latest Reports Component
- Create `src/components/dashboard/competitor-detail/LatestReports.tsx` as a client component
- Accept props: `reports: Report[]`, `competitorName: string`
- Display section heading "Latest Reports" with count badge
- Filter and show only the 3-4 most recent reports for this competitor
- Use a grid layout (grid-cols-1 md:grid-cols-2 lg:grid-cols-3) to display ReportPreviewCard components
- Each card should show report name, type badge, date, and mock insights preview (2-3 bullet points as placeholder)
- Add "View All Reports" link/button at the bottom that navigates to `/dashboard/reports` with a filter applied for this competitor
- Show empty state with FileQuestion icon if no reports exist

### Step 9: Build Ad Timeline Component
- Create `src/components/dashboard/competitor-detail/AdTimeline.tsx` as a client component
- Accept props: `ads: Ad[]`
- Implement client-side state for filters: dateRange (start/end), platform (multi-select), adType, searchQuery
- Display section heading "Ad Timeline" with total count badge
- Create filter bar with Select for platform, Input for search, and date range inputs
- Apply filters to ads array using utility functions
- Display filtered ads in a responsive grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4)
- Use AdCard component for each ad
- Implement simple pagination (show 12 ads per page) with Previous/Next buttons
- Show empty state with SearchX icon if no ads match filters
- Add "Strategy Changes" indicator by detecting date gaps or platform changes (simple text-based analysis)

### Step 10: Build Insights Dashboard Component
- Create `src/components/dashboard/competitor-detail/InsightsDashboard.tsx` as a client component
- Accept props: `insights: AdInsight[]`
- Display section heading "Insights & Trends"
- Create three subsections using Card components:
  - **Publishing Frequency**: Show metrics for ads per week/month with trend arrows, using Table or simple stat display
  - **Message Types**: Categorize ads by detected message type (promotional, educational, seasonal, etc.) with percentages and Badge components
  - **Strategy Evolution**: Show timeline of strategy changes with text descriptions and dates (e.g., "Increased LinkedIn focus in Q4", "Shifted to video ads in November")
- Use MetricCard for individual KPIs
- Display trends with up/down arrows and percentage changes
- Use Separator between subsections
- Show data visualizations as text-based tables or stat grids (no charting library needed)

### Step 11: Create Main Detail Page
- Create `src/app/dashboard/competitors/[id]/page.tsx` as the main page component
- Extract `id` from params using Next.js 15 App Router pattern with async params
- Use `getCompetitorById`, `getAdsByCompetitorId`, `getTasksByCompetitorId`, `getInsightsByCompetitorId`, `getReportsByCompetitorId` to fetch all data
- Handle case where competitor is not found (redirect to 404 or show error message)
- Import all section components created in previous steps
- Render page layout with proper spacing (space-y-6 or space-y-8)
- Structure layout:
  1. CompetitorHeader at top
  2. OverviewCards below header
  3. Two-column layout (lg:grid-cols-3) for remaining sections:
     - Left column (lg:col-span-2): AdTimeline, InsightsDashboard stacked
     - Right column (lg:col-span-1): AdAnalysisPanel, LatestReports stacked
  4. Use responsive breakpoints to stack on mobile
- Add loading state using Skeleton components
- Add error boundary handling
- Set page metadata (title, description) using Next.js metadata API

### Step 12: Add Navigation from Competitors List
- Open `src/components/dashboard/competitors/columns.tsx`
- Add a clickable row action or make the competitor name a link
- Import `Link` from 'next/link'
- Update the name cell render function to wrap name in Link component pointing to `/dashboard/competitors/${row.original.id}`
- Add hover effect to indicate clickability
- Test navigation flow from list to detail page

### Step 13: Verify Responsive Design
- Review all components for proper responsive classes (sm:, md:, lg:, xl:)
- Ensure cards stack properly on mobile (grid-cols-1)
- Verify tables are scrollable on mobile (overflow-x-auto)
- Test filter controls work on small screens
- Ensure buttons and inputs have proper touch targets (min height/width)
- Check that all text is readable on all screen sizes

### Step 14: Add Polish and Accessibility
- Review all components for proper semantic HTML
- Add aria-labels to icon-only buttons
- Ensure all images have alt text (or use decorative role)
- Verify keyboard navigation works for all interactive elements
- Add loading states with aria-live regions where appropriate
- Ensure color contrast meets WCAG AA standards
- Add focus visible styles to interactive elements
- Test screen reader compatibility for critical paths

### Step 15: Run Validation Commands
- Execute validation commands to ensure no regressions
- Fix any TypeScript errors
- Fix any linting errors
- Test the page in development mode
- Verify all links and interactions work correctly

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run build` - Build the Next.js application to check for TypeScript and build errors
- `pnpm run lint` - Run ESLint to ensure code quality and catch potential issues
- Manual testing checklist:
  - Navigate to `/dashboard/competitors` and click on a competitor name
  - Verify detail page loads with all sections visible
  - Test "New Analysis" button opens dialog and submits successfully
  - Test Ad Timeline filters (platform, date range, search) work correctly
  - Test pagination on Ad Timeline
  - Verify all cards display correct data
  - Test responsive behavior by resizing browser window
  - Verify navigation back to competitors list works
  - Test with different competitor IDs (1-5) to ensure data loads correctly
  - Check browser console for errors or warnings

## Notes

### Design Consistency
- All components must use existing shadcn/ui components to maintain visual consistency
- Follow the color scheme and spacing patterns from existing dashboard components
- Use the same Badge variants (Active=green, Inactive=gray, Monitoring=yellow) as CompetitorsTable
- Match button styles and hover effects with existing components

### Performance Considerations
- Use client-side filtering for Ad Timeline to avoid server requests
- Implement pagination to limit rendered ads to 12-20 per page
- Consider lazy loading for images in AdCard components
- Use React.memo for expensive components if needed

### Future Enhancements
- This implementation uses mock data; document where API endpoints should be integrated
- Consider adding real-time updates for analysis task status using polling or websockets
- Plan for data export functionality (CSV, PDF) for reports and ads
- Consider adding comparison view to compare multiple competitors side-by-side

### Accessibility Notes
- Ensure all interactive elements are keyboard accessible
- Use proper ARIA attributes for dynamic content (loading states, live regions)
- Maintain sufficient color contrast for text and badges
- Provide text alternatives for icon-only buttons

### Data Structure Notes
- The `Report` type may need a `competitorId` field added to properly associate reports with competitors
- Consider adding timestamps to all data types for proper sorting and filtering
- Analysis tasks should track who initiated them (if user auth is added later)

### File Organization
- All competitor detail components are grouped in `src/components/dashboard/competitor-detail/` directory
- This keeps the component tree organized and makes it easy to find related components
- Consider creating an `index.ts` barrel export for cleaner imports in the main page
