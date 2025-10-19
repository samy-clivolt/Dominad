# Chore: Ads Table Management and Detail Dialog

## Chore Description
Implement comprehensive ads management functionality including:
1. Create a dedicated ads table with select and delete capabilities (similar to the competitors table pattern)
2. Add a detailed ad dialog that displays all scraped information stored in the database
3. Include platform-specific content display (images for Google Search, videos for YouTube)
4. Display comprehensive ad metadata (dates, activity length, status, URLs)
5. Add impression and region diagrams/visualizations
6. Use only shadcn/ui components for UI consistency

## Relevant Files
Use these files to resolve the chore:

- **src/lib/db/schema.ts** - Contains the `ads` table schema with all available fields (title, description, platform, imageUrl, firstSeenDate, lastSeenDate, status, clickThroughUrl, impressionsLowerBound, impressionsUpperBound, regions, etc.)

- **src/app/api/ads/route.ts** - API route for fetching ads by competitorId (GET) and creating ads (POST)

- **src/app/api/ads/[id]/route.ts** - API route for single ad operations (GET, PATCH, DELETE). Already has DELETE endpoint implemented.

- **src/lib/db/repositories/ads.ts** - Repository with CRUD operations for ads including `remove()` function for deletion and `getByCompetitorId()` for fetching

- **src/app/dashboard/competitors/[id]/page.tsx** - Competitor detail page where ads are currently displayed via AdTimeline component. This is where we'll add the new ads table.

- **src/components/dashboard/competitor-detail/AdTimeline.tsx** - Current ad display component with filtering. This shows the pattern for ad display but we need a table view.

- **src/components/dashboard/competitor-detail/AdCard.tsx** - Individual ad card component showing basic ad info with image/video display logic

- **src/components/dashboard/competitors/columns.tsx** - Example of table columns definition with select checkbox and actions dropdown using TanStack Table

- **src/components/dashboard/competitors/data-table.tsx** - Reusable data table component with pagination, sorting, filtering, and row selection

- **src/components/dashboard/DeleteCompetitorDialog.tsx** - Example dialog pattern for deletion confirmation

- **src/lib/dashboard/types.ts** - TypeScript types for Ad, AdPlatform, AdStatus, etc.

- **src/lib/dashboard/utils.ts** - Utility functions including `formatRelativeDate()` and `getStatusColor()`

- **src/components/ui/** - All shadcn/ui components (dialog, table, checkbox, badge, button, etc.)

### New Files

- **src/components/dashboard/ads/columns.tsx** - Column definitions for ads data table with select, platform badges, status, dates, and actions

- **src/components/dashboard/ads/data-table.tsx** - Ads-specific data table wrapper (can reuse the generic DataTable if appropriate or create ads-specific filtering)

- **src/components/dashboard/ads/AdDetailDialog.tsx** - Comprehensive ad details dialog showing all scraped information with platform-specific rendering

- **src/components/dashboard/ads/DeleteAdsDialog.tsx** - Bulk delete confirmation dialog for selected ads

- **src/components/dashboard/ads/AdImpressionsChart.tsx** - Chart component showing impression ranges/data

- **src/components/dashboard/ads/AdRegionsChart.tsx** - Chart/visualization component for regions data

- **src/components/dashboard/competitor-detail/AdsManagementPanel.tsx** - New panel component integrating the ads table with management controls (replaces or complements AdTimeline)

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create Ads Table Column Definitions
- Create `src/components/dashboard/ads/columns.tsx`
- Define TanStack Table columns for the ads table:
  - `select` column with checkbox for row selection (header checkbox selects all)
  - `view` column with eye icon to open detail dialog
  - `title` column (sortable, clickable to open detail dialog)
  - `platform` column with badge showing platform name and appropriate icon/logo
  - `adType` column with badge (text/video/image/carousel)
  - `status` column (sortable) with color-coded badge (Active/Paused/Removed)
  - `firstSeenDate` column (sortable) with formatted date
  - `lastSeenDate` column (sortable) with formatted date
  - `activityLength` computed column showing days between first and last seen
  - `impressions` column showing range (lowerBound - upperBound) if available
  - `regions` column showing region badges (first 2-3, with +N for more)
  - `actions` dropdown menu with "View Details", "Copy URL", "Delete Ad" options
- Use appropriate lucide-react icons for platforms (Chrome for Google Search, Youtube, etc.)
- Apply color coding using `getStatusColor()` utility
- Use Link components where appropriate for navigation

### 2. Create Ads Data Table Component
- Create `src/components/dashboard/ads/data-table.tsx`
- Option A: Reuse the generic `DataTable` component from `src/components/dashboard/competitors/data-table.tsx`
- Option B: Create ads-specific table with enhanced filtering:
  - Platform filter (dropdown: All/Google Search/YouTube/etc.)
  - Status filter (dropdown: All/Active/Paused/Removed)
  - Ad type filter (dropdown: All/text/video/image/carousel)
  - Date range filter (start and end date inputs)
  - Search by title/description
- Include pagination, sorting, row selection
- Add bulk actions toolbar when rows are selected (delete selected ads)
- Display selection count and total count

### 3. Create Delete Ads Dialog Component
- Create `src/components/dashboard/ads/DeleteAdsDialog.tsx`
- Follow the pattern from `DeleteCompetitorDialog.tsx`
- Support both single ad deletion and bulk deletion
- Show count of ads to be deleted
- Show warning about permanent deletion
- Include loading state during deletion
- Call DELETE `/api/ads/[id]` endpoint for each selected ad
- Handle errors gracefully with toast notifications
- Close dialog and refresh table on success

### 4. Create Ad Detail Dialog Component
- Create `src/components/dashboard/ads/AdDetailDialog.tsx`
- Use shadcn Dialog component for modal display
- Structure with DialogHeader, DialogContent, DialogFooter
- **Header Section:**
  - Display ad title prominently
  - Show platform badge with logo/icon
  - Show status badge with color coding
- **Media Section (conditional based on platform and adType):**
  - For Google Search with `imageUrl`: Display image with aspect-video container
  - For YouTube (adType=video) with `imageUrl`: Display video player with controls
  - Use video element with controls, muted, loop, preload="metadata"
  - Handle loading and error states for media
  - Fallback to gradient background if no media available
- **Information Grid:**
  - Description (full text, not truncated)
  - Ad Type (badge)
  - First Seen Date (formatted with `formatRelativeDate()`)
  - Last Seen Date (formatted with `formatRelativeDate()`)
  - Activity Length (calculated: days between first and last seen, e.g., "45 days")
  - Status (badge with icon showing Active/Paused/Removed)
  - Click-through URL (if available, as clickable external link with ExternalLink icon)
  - Preview URL (if available, as clickable external link)
- **Keywords Section** (if targetKeywords available):
  - Display keywords as badges
  - Scrollable if many keywords
- **Impressions Section:**
  - Integrate AdImpressionsChart component
  - Show impression range visualization
  - Display numeric range clearly
- **Regions Section:**
  - Integrate AdRegionsChart component
  - Show regions as badges or list
  - Consider map visualization if feasible with simple components
- **Footer:**
  - Close button
  - Optional: Edit button (if editing is desired)
  - Optional: Delete button (with confirmation)
- Receive ad ID or ad object as prop
- Fetch ad details if only ID provided

### 5. Create Ad Impressions Chart Component
- Create `src/components/dashboard/ads/AdImpressionsChart.tsx`
- Display impression data from `impressionsLowerBound` and `impressionsUpperBound`
- Use simple visualization (progress bar, range display, or text-based)
- Since we don't have a charting library installed, use creative shadcn components:
  - Use Progress component to show relative impression strength
  - Use Card with visual indicators
  - Display numeric range prominently: "1,000 - 10,000 impressions"
- Handle case where impression data is not available
- Keep it simple and clean

### 6. Create Ad Regions Chart Component
- Create `src/components/dashboard/ads/AdRegionsChart.tsx`
- Display regions from the `regions` array (ISO country codes)
- Simple display options:
  - Grid of Badge components for each region
  - List view with separators
  - Use Accordion for grouped/collapsible view if many regions
- Consider showing count of regions
- Handle empty regions array gracefully
- No need for complex map visualization unless trivial to implement

### 7. Create Ads Management Panel Component
- Create `src/components/dashboard/competitor-detail/AdsManagementPanel.tsx`
- This is a new component that wraps the ads table functionality
- Structure:
  - Card component containing the table
  - CardHeader with title "Ads Management", count badge, and action buttons
  - Action buttons: "Delete Selected" (enabled when rows selected), "Refresh"
  - CardContent with the ads DataTable
- Manage state for:
  - Selected ad IDs (for bulk operations)
  - Delete dialog open state
  - Ad detail dialog open state and selected ad
- Implement handler functions:
  - `handleDeleteAds(adIds: string[])` - Opens delete confirmation dialog
  - `handleDeleteConfirm()` - Performs deletion via API, shows toast, refreshes data
  - `handleViewAdDetail(ad: Ad)` - Opens detail dialog with ad data
  - `handleRefresh()` - Refetches ads from API
- Integrate AdDetailDialog and DeleteAdsDialog components
- Accept `competitorId` as prop to fetch relevant ads
- Fetch ads using the API: GET `/api/ads?competitorId={id}`
- Handle loading and error states

### 8. Integrate Ads Management Panel into Competitor Detail Page
- Edit `src/app/dashboard/competitors/[id]/page.tsx`
- Import the new `AdsManagementPanel` component
- Add the panel to the layout, likely replacing or below the existing `AdTimeline` component
- Option A: Replace `AdTimeline` entirely with `AdsManagementPanel`
- Option B: Keep `AdTimeline` for visual card view and add `AdsManagementPanel` as a separate tab or section
- Recommendation: Add as a separate section titled "Ad Management" or replace `AdTimeline` depending on UX preference
- Pass `competitorId` prop to the AdsManagementPanel
- Ensure proper data flow and state management
- The panel should automatically fetch and display ads for the competitor

### 9. Add Platform Logos/Icons
- Create a utility function or constant mapping in `src/lib/dashboard/constants.ts` or `utils.ts`:
  - Map platform names to lucide-react icons:
    - "Google Search" → `<Globe />` or `<Chrome />`
    - "Google Display" → `<Monitor />`
    - "YouTube" → `<Youtube />`
    - "Facebook" → `<Facebook />`
    - "Instagram" → `<Instagram />`
    - "LinkedIn" → `<Linkedin />`
- Use these icons consistently in:
  - Ads table columns (platform column)
  - Ad detail dialog header
  - Any badges showing platform
- Style icons appropriately with size and color classes

### 10. Implement Activity Length Calculation
- Add utility function `calculateActivityLength(firstSeenDate: string, lastSeenDate: string): string` in `src/lib/dashboard/utils.ts`
- Calculate difference in days between first and last seen dates
- Return formatted string: "X days", "1 day", or "Active for X days"
- Handle edge cases:
  - Same day: "Less than 1 day" or "New"
  - Missing dates: "Unknown"
- Use this utility in:
  - Ads table column for activity length
  - Ad detail dialog information section

### 11. Add Error Handling and Loading States
- In `AdsManagementPanel`:
  - Show skeleton loaders while fetching ads data
  - Display error message if API call fails
  - Show empty state if no ads found: "No ads found for this competitor"
  - Use Skeleton component from shadcn/ui for loading states
- In `AdDetailDialog`:
  - Show spinner or skeleton while fetching ad details (if fetching by ID)
  - Handle media loading errors (image/video not found)
  - Display fallback content if critical data is missing
- In delete operations:
  - Disable buttons and show loading spinner during deletion
  - Handle API errors with user-friendly error messages via toast
  - Optimistic UI updates or manual refresh after deletion

### 12. Add Toast Notifications for User Feedback
- Use sonner toast for all user actions:
  - "Ad deleted successfully"
  - "X ads deleted successfully" (for bulk delete)
  - "Failed to delete ad: [error message]"
  - "Failed to load ads: [error message]"
- Import and use `toast` from 'sonner'
- Provide clear, actionable messages
- Use appropriate toast variants: success, error, info

### 13. Test Table Selection and Bulk Delete
- Manually test:
  - Individual row selection via checkbox
  - Select all rows via header checkbox
  - Partial selection (indeterminate state)
  - Bulk delete with multiple ads selected
  - Single ad delete from actions menu
  - Delete confirmation dialog displays correct count
  - Table refreshes after deletion
  - Selection state resets after deletion
- Verify row selection count display is accurate
- Ensure delete action is disabled when no rows selected

### 14. Test Ad Detail Dialog Display
- Manually test with different ad types:
  - Google Search ad with image (should show image)
  - YouTube video ad (should show video player)
  - Ad without media (should show fallback)
  - Ad with all fields populated (should display all info)
  - Ad with minimal data (should handle gracefully)
- Test dialog interactions:
  - Opens when clicking ad title or view icon
  - Closes via X button or clicking outside
  - Displays all information sections correctly
  - Links are clickable and open in new tab
  - Charts/visualizations render properly
  - Responsive layout on different screen sizes

### 15. Test Cross-Platform Display
- Verify platform logos display correctly for each platform type
- Check that platform-specific rendering works:
  - Image display for Google Search
  - Video player for YouTube
  - Fallback for other platforms
- Ensure icons are consistently sized and colored
- Test badge styling for different platforms

### 16. Verify API Integration
- Test API endpoints are called correctly:
  - GET `/api/ads?competitorId={id}` fetches ads for competitor
  - DELETE `/api/ads/[id]` deletes individual ads
  - Proper error handling for 404, 500, etc.
- Verify data refreshes after operations
- Check network tab for proper request/response
- Ensure authentication/authorization if applicable

### 17. Code Cleanup and Optimization
- Remove any console.log statements
- Ensure proper TypeScript types for all props and state
- Add JSDoc comments to new utility functions
- Verify all imports are used and necessary
- Check for any unused variables or code
- Ensure consistent code formatting
- Follow existing code style and patterns from the codebase

### 18. Run Validation Commands
- Execute the validation commands listed below to ensure zero regressions
- Fix any errors that arise before considering the chore complete

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Run ESLint to check for code quality issues and ensure no linting errors
- `pnpm run build` - Build the Next.js application to verify no TypeScript errors or build failures
- Manual testing: Navigate to `/dashboard/competitors/[id]` and verify:
  - Ads table displays correctly with all columns
  - Checkboxes for row selection work
  - Bulk delete functionality works
  - Individual ad delete works
  - Ad detail dialog opens and displays all information
  - Platform logos/icons appear correctly
  - Media (images/videos) display properly
  - Impressions and regions visualizations render
  - All filters and sorting work in the table
  - Pagination functions correctly
  - Toast notifications appear for actions
  - No console errors appear in browser DevTools

## Notes

### Database Schema Reference
The `ads` table has the following fields available for display:
- `id` (primary key)
- `competitorId` (foreign key)
- `title`
- `description`
- `platform` (enum: Google Search, Google Display, YouTube, Facebook, Instagram, LinkedIn)
- `imageUrl` (can be image URL or video path)
- `detectedDate` (ISO string)
- `firstSeenDate` (ISO string)
- `lastSeenDate` (ISO string)
- `status` (enum: Active, Paused, Removed)
- `adType` (text, video, image, carousel)
- `targetKeywords` (JSON array of strings)
- `clickThroughUrl` (landing page URL)
- `previewUrl` (ad preview URL)
- `impressionsLowerBound` (number)
- `impressionsUpperBound` (number)
- `regions` (JSON array of ISO country codes)
- `createdAt`, `updatedAt` (timestamps)

### Design Considerations
- Follow the existing design patterns from CompetitorsTable and related components
- Use consistent spacing, colors, and typography with shadcn/ui theme
- Ensure responsive design works on mobile, tablet, and desktop
- Keep the UI clean and not cluttered - use progressive disclosure (dialogs, accordions)
- Consider UX: confirmations for destructive actions, loading states, error handling

### Chart/Visualization Libraries
- The project does NOT have charting libraries like recharts, chart.js installed
- Use creative solutions with existing shadcn components:
  - Progress bars for impressions
  - Badges and lists for regions
  - Card components with visual indicators
  - Consider installing a lightweight chart library if absolutely needed (but try to avoid)

### Video Handling
- Videos are stored locally in `public/videos/` directory (if downloaded via yt-dlp)
- Video URLs in `imageUrl` field can be:
  - Local paths: `/videos/[filename].mp4`
  - External URLs: YouTube URLs, etc.
- Video player should handle both local and external videos
- Preload metadata only to avoid autoplay and bandwidth issues
- Provide controls for user to play/pause

### Activity Length Calculation
- First seen date: when ad was first detected
- Last seen date: when ad was last observed active
- Activity length = days between these dates
- This gives an indication of how long the ad campaign has been running
- Useful metric for competitive analysis

### Bulk Operations Best Practices
- Always confirm before bulk delete (show count)
- Provide option to select/deselect all
- Show clear feedback during bulk operations
- Handle partial failures gracefully (some ads delete, some fail)
- Consider implementing undo functionality or soft delete in future

### Future Enhancements (Out of Scope for This Chore)
- Edit ad functionality
- Export ads data (CSV, JSON)
- Advanced analytics and trends
- Ad comparison view
- Filtering by multiple criteria simultaneously
- Search across multiple competitors
- Scheduling ad scans
- Real-time updates via WebSockets
