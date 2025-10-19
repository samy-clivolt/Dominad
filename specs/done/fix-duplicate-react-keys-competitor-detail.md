# Chore: Fix Duplicate React Keys on Competitor Detail Page

## Chore Description
Fix the React warning "Encountered two children with the same key" occurring on the `/dashboard/competitors/3` page. This error happens because the `allAds` array combines both `scrapedAds` and `staticAds`, but after scraping completes, the database is refreshed which causes the same ads to appear in both arrays with duplicate IDs. React requires unique keys for all children in a list to properly track component identity and optimize re-renders.

**Error Details:**
- **Page**: `/dashboard/competitors/3`
- **Error Type**: Console Error (React)
- **Message**: "Encountered two children with the same key, `TgWXS8lefZL3Ljq7IHiX4`. Keys should be unique so that components maintain their identity across updates."
- **Root Cause**: After Google Ads scraping completes, the `handleScrapeComplete` function refreshes ads from the database (lines 108-111 in `page.tsx`), but these refreshed ads are set to `staticAds`. Meanwhile, the newly scraped ads remain in `scrapedAds`. Since both arrays contain the same ads (the database refresh returns all ads including the just-scraped ones), the `allAds` array ends up with duplicates, causing React key conflicts.

## Relevant Files
Use these files to resolve the chore:

### `src/app/dashboard/competitors/[id]/page.tsx`
- **Why relevant**: This is the main page component where the duplicate key issue occurs
- Contains the state management for `scrapedAds`, `staticAds`, and `allAds`
- The `handleScrapeComplete` function (lines 103-112) refreshes database ads but doesn't clear `scrapedAds`
- The `useEffect` on lines 82-84 combines both arrays without deduplication

### `src/components/dashboard/competitor-detail/AdTimeline.tsx`
- **Why relevant**: This component renders the list of ads with keys (line 208)
- Uses `ad.id` as the key for rendering `<AdCard>` components
- Any duplicate IDs will cause React to throw the duplicate key warning

### `src/components/dashboard/competitor-detail/OverviewCards.tsx`
- **Why relevant**: Uses the `ads` array to calculate metrics (line 17)
- Should display correct counts after deduplication

### `src/components/dashboard/competitor-detail/InsightsDashboard.tsx`
- **Why relevant**: Renders multiple lists of insights with keys (lines 99, 135, 172, 213)
- Uses `insight.id` as keys - needs to be verified for uniqueness

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Fix the duplicate ads issue in competitor detail page
- Open `src/app/dashboard/competitors/[id]/page.tsx`
- Modify the `handleScrapeComplete` function (lines 103-112) to clear the `scrapedAds` state after refreshing from database, since the database refresh already includes the newly scraped ads
- Change line 104 from `setScrapedAds(ads)` to just storing the count for the toast message
- After setting `staticAds` with the refreshed data (line 110), clear `scrapedAds` by calling `setScrapedAds([])` to prevent duplicates
- This ensures that once ads are saved to the database and refreshed, they only appear in `staticAds`, not in both arrays

### 2. Add deduplication logic as a safety measure
- In `src/app/dashboard/competitors/[id]/page.tsx`, modify the `useEffect` on lines 82-84
- Instead of simply concatenating arrays with `setAllAds([...scrapedAds, ...staticAds])`, implement deduplication logic
- Use a `Map` or `Set` based on `ad.id` to ensure each ad appears only once
- Prefer ads from `staticAds` over `scrapedAds` when duplicates exist (database is source of truth)
- This provides a safety net even if the issue reoccurs from other code paths

### 3. Verify insight rendering doesn't have duplicate keys
- Open `src/components/dashboard/competitor-detail/InsightsDashboard.tsx`
- Review the four places where `insight.id` is used as a key (lines 99, 135, 172, 213)
- Verify that the API route `/api/ad-insights` ensures unique IDs for all insights
- If needed, open `src/app/api/ad-insights/route.ts` to verify ID generation uses `nanoid()` correctly
- Ensure the same insight isn't returned multiple times from the database query

### 4. Test the fix manually
- Start the development server with `pnpm dev`
- Navigate to `/dashboard/competitors/3` (or any competitor detail page)
- Open browser DevTools console
- Click "Scrape Google Ads" button and complete a scrape operation
- Verify no duplicate key warnings appear in the console
- Verify the ads display correctly without duplicates in the timeline
- Verify the overview cards show correct ad counts

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm build` - Build the Next.js application to catch any TypeScript errors or build-time issues
- `pnpm lint` - Run ESLint to ensure code quality standards are met
- Manual validation: Start dev server with `pnpm dev` and verify `/dashboard/competitors/3` page loads without React key errors in browser console
- Manual validation: Perform a Google Ads scrape operation and verify no duplicate ads appear and no console errors occur

## Notes
- The root cause is a state management issue where newly scraped ads remain in `scrapedAds` even after being persisted to the database and refreshed into `staticAds`
- The `allAds` array is computed by combining both arrays, leading to duplicates
- The fix prioritizes clearing the temporary `scrapedAds` state after database persistence, since `staticAds` becomes the single source of truth
- Deduplication in the `useEffect` provides additional safety against future regressions
- This is a client-side React rendering issue, not a database or API issue
- The nanoid library generates cryptographically strong unique IDs, so ID collisions are not the issue - the problem is the same ad object appearing in both state arrays
