# Chore: Dashboard Application with Sidebar Navigation and Data Tables

## Chore Description
Build a complete dashboard application with a responsive left sidebar navigation and two main pages (Competitors and Reports). The application will use shadcn/ui components for consistent styling and functionality. The sidebar will provide navigation between pages and collapse on mobile devices. Each page will feature a data table with sorting, filtering, and pagination capabilities. All data structures will be properly typed with TypeScript.

## Relevant Files
Use these files to resolve the chore:

- **src/app/page.tsx** - Currently contains the canvas UI; will be modified to serve as the main dashboard entry point with sidebar and routing logic
- **src/lib/canvas/types.ts** - Contains existing TypeScript type definitions; will be extended or referenced for new dashboard types
- **src/components/ui/button.tsx** - Existing shadcn/ui Button component; will be used in the sidebar and tables
- **src/components/ui/accordion.tsx** - Existing shadcn/ui component that may be useful for sidebar sections
- **src/components/ui/dropdown-menu.tsx** - Existing shadcn/ui component; will be used for table filters and actions
- **src/app/layout.tsx** - Root layout file that defines the application structure; may need modifications for dashboard layout
- **src/lib/utils.ts** - Contains utility functions like `cn()` for className management
- **package.json** - Contains project dependencies; may need additional shadcn/ui components installed

### New Files

- **src/components/ui/sidebar.tsx** - New shadcn/ui Sidebar component for left navigation
- **src/components/ui/table.tsx** - New shadcn/ui Table component for data display
- **src/components/ui/input.tsx** - New shadcn/ui Input component for search/filter functionality
- **src/components/ui/select.tsx** - New shadcn/ui Select component for dropdown filters
- **src/components/dashboard/Sidebar.tsx** - Main sidebar navigation component with links to Competitors and Reports
- **src/components/dashboard/CompetitorsTable.tsx** - Data table component for the Competitors page
- **src/components/dashboard/ReportsTable.tsx** - Data table component for the Reports page
- **src/lib/dashboard/types.ts** - TypeScript type definitions for Competitor and Report data structures
- **src/lib/dashboard/data.ts** - Mock data for competitors and reports (for development/testing)
- **src/app/dashboard/page.tsx** - Main dashboard page (default view)
- **src/app/dashboard/competitors/page.tsx** - Competitors page with data table
- **src/app/dashboard/reports/page.tsx** - Reports page with data table
- **src/app/dashboard/layout.tsx** - Dashboard-specific layout with sidebar

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Install Required shadcn/ui Components
- Run `npx shadcn@latest add table` to install the Table component
- Run `npx shadcn@latest add input` to install the Input component
- Run `npx shadcn@latest add select` to install the Select component
- Run `npx shadcn@latest add sidebar` to install the Sidebar component
- Run `npx shadcn@latest add badge` to install the Badge component (useful for status indicators)
- Run `npx shadcn@latest add checkbox` to install the Checkbox component (useful for table row selection)
- Verify all components are successfully added to `src/components/ui/`

### 2. Create TypeScript Type Definitions
- Create `src/lib/dashboard/types.ts` with the following interfaces:
  - `Competitor` interface with fields: id (string), name (string), website (string), marketShare (number), status (enum: 'Active' | 'Inactive' | 'Monitoring')
  - `Report` interface with fields: id (string), name (string), date (Date or string), type (enum: 'Competitive Analysis' | 'Market Research' | 'Performance' | 'Custom'), status (enum: 'Draft' | 'Published' | 'Archived')
  - `TableColumn<T>` generic interface for defining table columns
  - `SortConfig` interface with fields: key (string), direction ('asc' | 'desc')
  - `FilterConfig` interface for managing filter state
- Export all types for use throughout the application

### 3. Create Mock Data
- Create `src/lib/dashboard/data.ts` with mock data:
  - Export `mockCompetitors` array with at least 15-20 sample competitor entries covering different market shares and statuses
  - Export `mockReports` array with at least 15-20 sample report entries covering different types and statuses
  - Ensure data is typed using the interfaces from `src/lib/dashboard/types.ts`
  - Include varied data to properly test sorting, filtering, and pagination

### 4. Build Sidebar Navigation Component
- Create `src/components/dashboard/Sidebar.tsx`:
  - Use the shadcn/ui Sidebar component as a base
  - Implement navigation links to Dashboard (default), Competitors, and Reports pages
  - Add appropriate icons using lucide-react (e.g., LayoutDashboard, Users, FileText)
  - Include active state styling to highlight the current page
  - Ensure the sidebar is collapsible with a toggle button
  - Add proper TypeScript types for props and state

### 5. Build Competitors Data Table Component
- Create `src/components/dashboard/CompetitorsTable.tsx`:
  - Use shadcn/ui Table component for the base structure
  - Implement columns: Competitor Name, Website, Market Share (%), Status
  - Add sortable headers (clicking header sorts by that column)
  - Implement status filter dropdown using Select component
  - Add search/filter input for competitor name using Input component
  - Implement client-side pagination with controls (10, 25, 50 items per page)
  - Display market share with appropriate formatting (e.g., "15.2%")
  - Use Badge component to visually differentiate status values
  - Add proper TypeScript types for all props and internal state

### 6. Build Reports Data Table Component
- Create `src/components/dashboard/ReportsTable.tsx`:
  - Use shadcn/ui Table component for the base structure
  - Implement columns: Report Name, Date, Type, Status
  - Add sortable headers for all columns
  - Implement type filter dropdown using Select component
  - Implement status filter dropdown using Select component
  - Add search/filter input for report name using Input component
  - Implement client-side pagination with controls (10, 25, 50 items per page)
  - Format dates consistently (e.g., "Jan 15, 2024" or "2024-01-15")
  - Use Badge component to visually differentiate status and type values
  - Add proper TypeScript types for all props and internal state

### 7. Create Dashboard Page Structure
- Create `src/app/dashboard/layout.tsx`:
  - Import and integrate the Sidebar component
  - Create a responsive layout with sidebar on the left and main content area on the right
  - Implement mobile-responsive behavior: sidebar collapses to hamburger menu on small screens
  - Use proper TypeScript types for layout props
  - Ensure layout wraps all dashboard child pages

### 8. Create Dashboard Pages
- Create `src/app/dashboard/page.tsx`:
  - Implement a simple dashboard home/overview page
  - Display summary cards or welcome message
  - Add navigation suggestions to Competitors and Reports pages
  - Use proper TypeScript types
- Create `src/app/dashboard/competitors/page.tsx`:
  - Import and render CompetitorsTable component
  - Pass mock competitor data to the table
  - Add page title and description
  - Use proper TypeScript types
- Create `src/app/dashboard/reports/page.tsx`:
  - Import and render ReportsTable component
  - Pass mock report data to the table
  - Add page title and description
  - Use proper TypeScript types

### 9. Update Root Page to Navigate to Dashboard
- Modify `src/app/page.tsx`:
  - Either redirect to `/dashboard` on load or provide a clear navigation link to the dashboard
  - Alternatively, keep the existing canvas UI and add a navigation button to access the new dashboard
  - Ensure smooth user experience transitioning between pages
  - Maintain existing functionality if keeping the canvas UI

### 10. Implement Responsive Mobile Layout
- Update `src/components/dashboard/Sidebar.tsx`:
  - Add state management for sidebar open/closed on mobile
  - Implement hamburger menu button for mobile view
  - Add proper animations for sidebar slide-in/out
  - Ensure sidebar overlay on mobile doesn't block main content when closed
  - Use Tailwind breakpoints (md:, lg:) for responsive behavior
- Test responsive behavior at various breakpoints (mobile: <768px, tablet: 768px-1024px, desktop: >1024px)

### 11. Add Table Enhancements
- In both CompetitorsTable and ReportsTable components:
  - Implement row hover effects for better UX
  - Add "No results found" state when filters return empty results
  - Add loading state placeholder (for future API integration)
  - Implement "Clear filters" button when filters are active
  - Ensure pagination updates correctly when filters change
  - Add row count display (e.g., "Showing 1-10 of 47 results")
  - Ensure sort state is visually indicated (arrows or icons on headers)

### 12. Styling and Polish
- Ensure consistent styling across all dashboard components using Tailwind CSS
- Verify color scheme matches existing application theme
- Add proper spacing, padding, and margins for visual hierarchy
- Ensure all interactive elements (buttons, links, inputs) have proper hover and focus states
- Test color contrast for accessibility
- Add smooth transitions for interactive elements
- Ensure tables are properly styled with borders, alternating row colors, etc.

### 13. Type Safety Verification
- Run TypeScript compiler (`npx tsc --noEmit`) to check for type errors
- Ensure all components have proper prop types defined
- Verify no implicit `any` types are used
- Add JSDoc comments to complex type definitions for better IDE support
- Ensure all event handlers have proper type annotations

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `npx tsc --noEmit` - Verify TypeScript compilation with no errors
- `pnpm build` - Build the Next.js application to ensure no build errors
- `pnpm lint` - Run ESLint to check code quality and catch potential issues
- `pnpm dev` - Start development server and manually verify:
  - Dashboard loads at `/dashboard`
  - Sidebar navigation works (clicking links navigates to correct pages)
  - Sidebar collapses on mobile viewports
  - Competitors table displays, sorts, filters, and paginates correctly
  - Reports table displays, sorts, filters, and paginates correctly
  - All interactive elements (buttons, inputs, dropdowns) work as expected
  - Responsive layout works on mobile, tablet, and desktop viewports
  - No console errors appear in browser developer tools

## Notes
- The application currently uses CopilotKit and Mastra for AI-powered canvas functionality. The new dashboard should coexist with this existing functionality rather than replace it
- Consider keeping the existing canvas UI at the root path (`/`) and placing the dashboard at `/dashboard` to preserve existing features
- The project uses pnpm as the package manager - ensure all commands use pnpm
- shadcn/ui components are already partially installed (button, accordion, dropdown-menu, etc.) - new components should follow the same installation pattern
- The project uses Next.js 15 with the App Router - ensure all pages follow the App Router conventions
- For future enhancement, the mock data in `src/lib/dashboard/data.ts` can be replaced with API calls without changing component interfaces
- Consider adding export functionality (CSV/Excel) to tables in future iterations
- Consider adding bulk actions (select multiple rows, delete, etc.) in future iterations
- Ensure proper error boundaries are in place for production reliability
