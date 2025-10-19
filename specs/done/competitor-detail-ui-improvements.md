# Chore: Competitor Detail UI Improvements

## Chore Description
This chore addresses three UI/UX improvements for the competitor detail page (`/dashboard/competitors/[id]`):

1. **Button Alignment Issue**: The `Edit` button in the `CompetitorHeader` component and the `Scrape Google Ads` button in the page layout are not properly aligned.

2. **Button Text and Icon Update**: Change the "Scrape Google Ads" button text to "Spy" and replace the Download icon with a more appropriate spy-themed icon (Eye icon from lucide-react).

3. **Last Scan Date Accuracy**: Update the "Last Scan" metric in the `OverviewCards` component to display the most recent `detectedDate` from the `ad_creatives` table instead of using the `analysis_tasks` table. This accurately reflects when ads were last scraped via Apify.

## Relevant Files
Use these files to resolve the chore:

- **`src/app/dashboard/competitors/[id]/page.tsx`** (Lines 162-168)
  - Contains the layout with the "Scrape Google Ads" button that needs text/icon update
  - Currently renders the button alongside `CompetitorHeader` causing alignment issues
  - Need to update button text from "Scrape Google Ads" to "Spy"
  - Need to change the icon from `Download` to `Eye`

- **`src/components/dashboard/competitor-detail/CompetitorHeader.tsx`** (Lines 34-65)
  - Contains the `Edit` button that is misaligned with the scrape button
  - Currently renders the Edit button in its own flex container (line 59)
  - Need to restructure to ensure proper alignment with the scrape button

- **`src/components/dashboard/competitor-detail/OverviewCards.tsx`** (Lines 19-26, 62-67)
  - Currently calculates "Last Scan" date from `analysis_tasks` table via `endDate`
  - Need to update to fetch the most recent `detectedDate` from `ad_creatives` table instead
  - The metric card displays on line 62-67

- **`src/lib/db/repositories/ad-creatives.ts`** (Lines 30-36)
  - Contains `getByCompetitorId` function that fetches creatives ordered by `detectedDate` (descending)
  - Will be used to get the most recent scrape date
  - Already has the proper ordering logic in place

### New Files
No new files need to be created for this chore.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Fix Button Alignment in Competitor Detail Page
- Open `src/app/dashboard/competitors/[id]/page.tsx`
- Locate the header section (lines 162-168) where `CompetitorHeader` and the scrape button are rendered
- Currently, the structure has the button outside of `CompetitorHeader`, which causes alignment issues
- The `CompetitorHeader` component already has its own button container (line 59-64 in CompetitorHeader.tsx)
- **Decision**: Move the scrape button logic into the `CompetitorHeader` component to centralize button rendering and ensure proper alignment
- Pass the scrape dialog open handler as a prop to `CompetitorHeader`
- Update the component to render both `Edit` and `Spy` buttons in the same flex container with consistent spacing

### Step 2: Update Button Text and Icon
- In `src/app/dashboard/competitors/[id]/page.tsx`:
  - Update the import statement to include `Eye` icon instead of `Download` from `lucide-react` (line 20)
  - Pass the updated icon and text props to `CompetitorHeader`
- In `src/components/dashboard/competitor-detail/CompetitorHeader.tsx`:
  - Add new props: `onScrape?: () => void` to the `CompetitorHeaderProps` interface
  - Import the `Eye` icon from `lucide-react`
  - Update the buttons container (lines 59-64) to include both Edit and Spy buttons
  - Add the new "Spy" button with `Eye` icon and proper styling matching the Edit button
  - Ensure both buttons are in the same flex container with gap spacing

### Step 3: Create Helper Function to Get Last Scrape Date
- In `src/lib/db/repositories/ad-creatives.ts`:
  - Add a new exported function `getMostRecentDetectedDate(competitorId: string): Promise<string | null>`
  - This function should:
    - Call `getByCompetitorId(competitorId)` which already orders by `detectedDate` descending
    - Return the first creative's `detectedDate` if exists, otherwise return `null`
  - Add proper JSDoc comments explaining the function's purpose

### Step 4: Update OverviewCards to Use Last Scrape Date from ad_creatives
- In `src/components/dashboard/competitor-detail/OverviewCards.tsx`:
  - Add a new prop `lastScrapeDate: string | null` to the `OverviewCardsProps` interface
  - Remove the logic that calculates `lastScanDate` from `analysis_tasks` (lines 19-26)
  - Update the "Last Scan" `MetricCard` (lines 62-67) to use the new `lastScrapeDate` prop
  - Keep the same display format using `formatRelativeDate` helper
  - Update description to say "Last ads scrape" instead of "Completed successfully"

### Step 5: Update Page Component to Fetch and Pass Last Scrape Date
- In `src/app/dashboard/competitors/[id]/page.tsx`:
  - Import `getMostRecentDetectedDate` from `@/lib/db/repositories/ad-creatives`
  - Add a new state variable: `const [lastScrapeDate, setLastScrapeDate] = useState<string | null>(null)`
  - In the `useEffect` hook that fetches competitor data (lines 45-60), add a call to fetch the last scrape date:
    ```typescript
    getMostRecentDetectedDate(competitorId).then(setLastScrapeDate);
    ```
  - Pass the `lastScrapeDate` as a prop to the `OverviewCards` component (line 171)
  - Update the prop after scrape completion in `handleScrapeComplete` function to refresh the date

### Step 6: Update CompetitorHeader Props and Rendering
- In `src/app/dashboard/competitors/[id]/page.tsx`:
  - Update the `CompetitorHeader` component call to pass the `onScrape` handler:
    ```typescript
    <CompetitorHeader
      competitor={competitor}
      onEdit={handleEditCompetitor}
      onScrape={() => setScrapeDialogOpen(true)}
    />
    ```
  - Remove the standalone button rendering (lines 164-167) since it will now be inside `CompetitorHeader`

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type-check all TypeScript files to ensure no type errors were introduced
- `pnpm lint` - Run ESLint to ensure code quality standards are met
- `pnpm build` - Build the Next.js application to ensure all components compile correctly

## Notes

### Icon Selection Rationale
The `Eye` icon from lucide-react is more appropriate than `Download` for a "Spy" action, as it conveys the concept of watching/observing competitor ads. This aligns better with the competitive intelligence theme of the application.

### Data Source Change Justification
The `analysis_tasks` table tracks AI-powered analysis workflows, which are separate from the ad scraping process. The `ad_creatives.detectedDate` field directly reflects when Apify last scraped ads, making it the more accurate data source for the "Last Scan" metric.

### Alignment Strategy
By moving the scrape button into the `CompetitorHeader` component, we ensure both action buttons (Edit and Spy) are rendered in the same flex container with consistent spacing and alignment. This is a more maintainable approach than trying to align buttons across different component boundaries.

### Database Query Performance
The `getMostRecentDetectedDate` function leverages the existing `getByCompetitorId` query which already has proper indexing and ordering. Since we only need the first result, this is an efficient approach that doesn't require additional database queries or indexes.

### Backward Compatibility
These changes are purely UI/UX improvements and do not affect the data model, API contracts, or existing functionality. All existing features (scraping, editing, analytics) will continue to work as expected.
