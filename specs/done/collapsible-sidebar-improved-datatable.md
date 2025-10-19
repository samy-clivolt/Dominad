# Chore: Collapsible Sidebar and Improved DataTable UI

## Chore Description
This chore involves two main improvements to the Dominad dashboard:

1. **Make the sidebar collapsible**: Replace the current basic sidebar implementation with the shadcn/ui sidebar-07 component, which provides a professional collapsible sidebar with icon mode. This will improve UX by allowing users to maximize screen real estate while maintaining quick access to navigation.

2. **Improve DataTable UI**: Enhance the current data tables (CompetitorsTable and ReportsTable) by implementing the TanStack Table patterns from shadcn/ui documentation. This includes better column definitions, improved pagination controls, enhanced filtering capabilities, and better visual styling to match modern data table standards.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

- **`src/app/dashboard/layout.tsx`** - Currently implements basic SidebarProvider. Needs to be updated to:
  - Use proper sidebar-07 structure with SidebarInset for proper layout
  - Add cookie-based persistence for sidebar state
  - Implement proper responsive behavior

- **`src/components/dashboard/Sidebar.tsx`** - Current basic sidebar implementation. Needs to be enhanced to:
  - Use sidebar-07 structure with header, content, and footer sections
  - Implement collapsible behavior with icon mode
  - Add SidebarRail for better UX
  - Add proper branding in header

- **`src/components/dashboard/CompetitorsTable.tsx`** - Current table with basic functionality. Needs refactoring to:
  - Separate column definitions into dedicated file
  - Use TanStack Table patterns from shadcn/ui docs
  - Improve pagination component styling
  - Add row selection capability
  - Enhance visual presentation

- **`src/components/dashboard/ReportsTable.tsx`** - Current table with basic functionality. Needs similar refactoring to:
  - Separate column definitions into dedicated file
  - Use TanStack Table patterns from shadcn/ui docs
  - Improve pagination component styling
  - Add row selection capability
  - Enhance visual presentation

- **`src/app/globals.css`** - Contains sidebar CSS variables. Needs verification that:
  - All required sidebar CSS variables are present
  - Variables match the sidebar-07 requirements

### New Files to Create

- **`src/components/dashboard/competitors/columns.tsx`** - New file for CompetitorsTable column definitions following TanStack Table patterns with proper typing and cell formatting

- **`src/components/dashboard/competitors/data-table.tsx`** - New reusable DataTable component for competitors following shadcn/ui patterns with sorting, filtering, pagination, and row selection

- **`src/components/dashboard/reports/columns.tsx`** - New file for ReportsTable column definitions following TanStack Table patterns with proper typing and cell formatting

- **`src/components/dashboard/reports/data-table.tsx`** - New reusable DataTable component for reports following shadcn/ui patterns with sorting, filtering, pagination, and row selection

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Install sidebar-07 component
- Run `npx shadcn@latest add sidebar` to ensure the latest sidebar component is installed
- Verify that `src/components/ui/sidebar.tsx` exists and contains all required components (SidebarProvider, Sidebar, SidebarInset, SidebarHeader, SidebarFooter, SidebarContent, SidebarGroup, SidebarMenu, SidebarRail, etc.)
- Verify that `src/app/globals.css` contains all required sidebar CSS variables for light and dark modes

### 2. Update dashboard layout for collapsible sidebar
- Modify `src/app/dashboard/layout.tsx` to:
  - Import cookies from 'next/headers' for state persistence
  - Read sidebar state from cookie (name: "sidebar_state")
  - Pass defaultOpen prop to SidebarProvider based on cookie value
  - Wrap main content in SidebarInset component for proper layout with inset variant
  - Keep SidebarTrigger in the header

### 3. Enhance the dashboard sidebar component
- Update `src/components/dashboard/Sidebar.tsx` to:
  - Change Sidebar component to use `collapsible="icon"` and `variant="inset"` props
  - Add SidebarHeader with branding (e.g., "Dominad" title or logo)
  - Keep existing SidebarContent with navigation items
  - Add SidebarFooter with user menu or settings (optional but recommended)
  - Add SidebarRail component at the end for toggle rail
  - Ensure icons and labels are properly structured for collapsible mode

### 4. Create CompetitorsTable column definitions
- Create new file `src/components/dashboard/competitors/columns.tsx`
- Define column definitions using TanStack Table ColumnDef type
- Include columns for: select checkbox, name, domain, googleAdvertiserId, industry, niche, targetCountries, targetLanguages, status, actions
- Implement proper cell formatting for each column (badges, links, tooltips, action dropdowns)
- Add sorting capabilities to appropriate columns
- Export columns array and Competitor type

### 5. Create CompetitorsTable DataTable component
- Create new file `src/components/dashboard/competitors/data-table.tsx`
- Implement DataTable component following shadcn/ui patterns
- Use TanStack Table hooks: useReactTable, getSortedRowModel, getFilteredRowModel, getPaginationRowModel
- Implement state management for: sorting, columnFilters, columnVisibility, rowSelection
- Create proper table structure with TableHeader and TableBody
- Add filter controls above table (search, status filter, clear button)
- Add pagination controls below table with page size selector
- Add column visibility toggle dropdown
- Display row selection count

### 6. Update CompetitorsTable to use new structure
- Modify `src/components/dashboard/CompetitorsTable.tsx` to:
  - Import columns from `./competitors/columns`
  - Import DataTable from `./competitors/data-table`
  - Keep existing state management for dialogs and CRUD operations
  - Pass columns and data to DataTable component
  - Keep dialog components (WorkflowTriggerDialog, CompetitorFormDialog, DeleteCompetitorDialog)
  - Ensure all handlers and callbacks remain functional

### 7. Create ReportsTable column definitions
- Create new file `src/components/dashboard/reports/columns.tsx`
- Define column definitions using TanStack Table ColumnDef type
- Include columns for: select checkbox, name, date, type, status
- Implement proper cell formatting for each column (date formatting, badges)
- Add sorting capabilities to all columns
- Export columns array and Report type

### 8. Create ReportsTable DataTable component
- Create new file `src/components/dashboard/reports/data-table.tsx`
- Implement DataTable component following shadcn/ui patterns (similar to CompetitorsTable)
- Use TanStack Table hooks for sorting, filtering, pagination
- Implement state management for table features
- Create proper table structure with enhanced UI
- Add filter controls (search, type filter, status filter)
- Add pagination controls with page size selector
- Add column visibility toggle
- Display row selection count

### 9. Update ReportsTable to use new structure
- Modify `src/components/dashboard/ReportsTable.tsx` to:
  - Import columns from `./reports/columns`
  - Import DataTable from `./reports/data-table`
  - Pass columns and data to DataTable component
  - Simplify component to just data passing and container logic
  - Remove internal table implementation (now in DataTable)

### 10. Test sidebar collapsibility
- Verify sidebar collapses to icon mode when trigger is clicked
- Verify sidebar state persists across page reloads (cookie-based)
- Test responsive behavior on mobile devices
- Verify all navigation items remain functional in both expanded and collapsed states
- Check that SidebarRail provides visual feedback and toggle capability

### 11. Test data tables functionality
- Verify sorting works on all sortable columns in both tables
- Test filtering by search, status, and type where applicable
- Verify pagination works correctly with different page sizes
- Test row selection (select all, individual selection)
- Verify column visibility toggle works
- Check that all existing CRUD operations still function (competitors table)
- Ensure responsive layout works on different screen sizes

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm build` - Build the Next.js application to ensure there are no TypeScript errors or build failures
- `pnpm lint` - Run ESLint to ensure code quality and no linting errors
- Manual testing in browser:
  - Navigate to `/dashboard/competitors` and verify table improvements and sidebar collapsibility
  - Navigate to `/dashboard/reports` and verify table improvements
  - Test all interactive features (sorting, filtering, pagination, row selection)
  - Test sidebar collapse/expand with cookie persistence
  - Test on mobile viewport for responsive behavior

## Notes

### Sidebar Implementation Notes
- The sidebar-07 component uses a collapsible icon mode that shows only icons when collapsed
- Cookie-based state persistence requires server-side cookie reading in layout.tsx (Next.js App Router pattern)
- The `SidebarInset` component is required when using `variant="inset"` to provide proper content spacing
- SidebarRail provides a hover area on the edge of the sidebar for easy toggling

### DataTable Implementation Notes
- TanStack Table provides headless UI - we control the rendering completely
- Column definitions should be separated into their own files for better maintainability
- The DataTable component should be generic and reusable across different data types
- Row selection state is managed by TanStack Table but we can access it for bulk operations
- Pagination, sorting, and filtering are all client-side with the current mock data setup

### Migration Strategy
- Both tables already use TanStack Table v8, so we're enhancing rather than replacing
- The refactor separates concerns: columns.tsx for definitions, data-table.tsx for rendering logic, parent component for business logic
- All existing functionality (CRUD operations, dialogs, toasts) should remain intact
- The visual improvements should be purely additive without breaking existing features

### CSS Variables
- The sidebar CSS variables are already present in globals.css (lines 29-36 for light mode, 63-70 for dark mode)
- No additional CSS changes should be needed unless custom styling is desired
- The existing color palette matches the Apple-inspired B2B SaaS design

### Testing Focus Areas
- Sidebar state persistence across page navigation and browser refresh
- Table sorting maintains correct order with all data types
- Filtering works correctly and updates pagination
- Row selection state is maintained during sorting/filtering
- Mobile responsiveness for both sidebar and tables
- All existing CRUD operations continue to work without issues
