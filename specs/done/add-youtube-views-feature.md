# Chore: Add YouTube View Count Display Feature

## Chore Description
Update the YouTube thumbnail API route to fetch and return view counts from the YouTube Data API v3. Add a `views` column to the `ad_creatives` database table to persist view count data. Display the view count in both the `AdCard.tsx` component (competitor detail page) and `AdDetailDialog.tsx` component (ad detail modal) for YouTube video ads.

This enhancement will provide users with immediate visibility into the popularity and reach of competitor YouTube video advertisements by displaying accurate view count metrics directly from YouTube's API.

## Relevant Files
Use these files to resolve the chore:

- **src/app/api/youtube/thumbnail/route.ts** (lines 1-126)
  - Current YouTube Data API integration that fetches thumbnail, title, and publishedAt
  - Needs to be updated to also fetch and return `viewCount` from statistics part
  - Already has proper error handling and API key validation in place

- **src/lib/db/schema.ts** (lines 80-111)
  - Contains the `ad_creatives` table schema definition
  - Needs a new `views` column added (integer type, nullable)
  - This is the normalized schema table where YouTube view counts should be stored

- **src/components/dashboard/competitor-detail/AdCard.tsx** (lines 1-169)
  - Component that displays ad cards in the competitor detail view
  - Already fetches YouTube metadata via `fetchYouTubeVideoMetadata`
  - Needs to display view count alongside impressions in the metadata section (lines 129-144)
  - Uses Eye icon for impressions display - can reuse for views

- **src/components/dashboard/ads/AdDetailDialog.tsx** (lines 1-369)
  - Dialog component showing detailed ad information
  - Renders comprehensive ad details including performance metrics
  - Needs to display view count in the Information section (lines 166-254)
  - Should format view count with proper number formatting (e.g., "1.2M views")

- **src/lib/dashboard/youtube-utils.ts** (lines 113-122)
  - Contains the `YouTubeVideoMetadata` interface returned by the thumbnail API
  - Needs to add optional `viewCount?: number` field to the interface
  - This interface is used by both AdCard and the API route

- **src/lib/dashboard/types.ts** (lines 165-186)
  - Contains the `Ad` interface used throughout the application
  - May need to add optional `views?: number` field for backward compatibility
  - This represents the denormalized view over the ad_creatives table

### New Files
None - all changes are modifications to existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update Database Schema
- Open `src/lib/db/schema.ts`
- Add a new `views` column to the `adCreatives` table (line 102, after `impressionsUpperBound`)
- Column definition: `views: integer("views")` (nullable, no default)
- This column will store the YouTube view count for video ads

### Step 2: Generate and Apply Database Migration
- Run `pnpm db:generate` to generate Drizzle migration files from the updated schema
- Run `pnpm db:push` to apply the migration and add the `views` column to the database
- Verify the migration succeeded without errors

### Step 3: Update YouTube Metadata Interface
- Open `src/lib/dashboard/youtube-utils.ts`
- Add `viewCount?: number` field to the `YouTubeVideoMetadata` interface (line 121, before closing brace)
- This makes the view count available to components that fetch YouTube metadata

### Step 4: Update YouTube Thumbnail API Route
- Open `src/app/api/youtube/thumbnail/route.ts`
- Change the `part` parameter in the API URL from `snippet` to `snippet,statistics` (line 58)
- Update the TypeScript interfaces to include statistics:
  - Add `statistics?: { viewCount?: string }` to `YouTubeVideoItem` interface (line 24, after snippet)
- Extract viewCount from the API response (line 91, after snippet const)
- Parse viewCount as integer: `const viewCount = video.statistics?.viewCount ? parseInt(video.statistics.viewCount, 10) : undefined`
- Add `viewCount` to the returned metadata object (line 111, after publishedAt)

### Step 5: Update Ad Type Interface (Optional)
- Open `src/lib/dashboard/types.ts`
- Add `views?: number` field to the `Ad` interface (line 183, after impressionsUpperBound)
- This provides backward compatibility for components using the Ad interface
- Also add `views?: number` to the `Creative` interface (line 215, after impressionsUpperBound) for the normalized schema

### Step 6: Display View Count in AdCard Component
- Open `src/components/dashboard/competitor-detail/AdCard.tsx`
- After the useEffect that fetches YouTube metadata (lines 23-45), the `youtubeMetadata` state will now include viewCount
- In the Metadata Section (lines 129-144), add a new div after the Publication Date section (after line 136)
- Display view count with proper formatting:
  ```tsx
  {/* View Count */}
  {youtubeMetadata?.viewCount && (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Eye className="h-3 w-3" />
      <span>{formatNumber(youtubeMetadata.viewCount)} views</span>
    </div>
  )}
  ```
- Import or create a `formatNumber` helper function to format large numbers (e.g., 1.2M, 450K)
- Position this before the impressions display so views appear first (YouTube metric) then impressions (Google Ads metric)

### Step 7: Display View Count in AdDetailDialog Component
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Fetch YouTube metadata including views when dialog opens
- Add state for YouTube metadata: `const [youtubeMetadata, setYoutubeMetadata] = useState<YouTubeVideoMetadata | null>(null);` (line 64)
- In the useEffect (lines 66-82), fetch YouTube metadata for video ads using `fetchYouTubeVideoMetadata`
- In the Information Section grid (lines 168-254), add a new row for view count after Activity Length (line 198)
- Display formatted view count:
  ```tsx
  {youtubeMetadata?.viewCount && (
    <div className="col-span-2">
      <p className="text-muted-foreground mb-0.5">YouTube Views</p>
      <p className="font-medium">{formatNumber(youtubeMetadata.viewCount)}</p>
    </div>
  )}
  ```
- Import or create the same `formatNumber` helper function used in AdCard

### Step 8: Create Number Formatting Utility
- Open `src/lib/dashboard/utils.ts` (or create if it doesn't exist)
- Add a `formatNumber` function to format large numbers with K/M/B suffixes:
  ```typescript
  export function formatNumber(num: number): string {
    if (num >= 1000000000) {
      return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    }
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    return num.toString();
  }
  ```
- Export this function for use in both AdCard and AdDetailDialog components

### Step 9: Handle Edge Cases
- Ensure view count is only displayed for video ads with valid YouTube URLs
- Handle cases where YouTube API fails or returns no view count gracefully (don't display the field)
- Add proper TypeScript typing throughout to avoid type errors
- Ensure existing functionality (thumbnails, titles) continues to work if viewCount is missing

### Step 10: Test the Implementation
- Start the development server with `pnpm dev`
- Navigate to the competitor detail page for a competitor with YouTube video ads
- Verify view counts appear in AdCard components with proper formatting
- Click on a video ad to open AdDetailDialog
- Verify view count appears in the Information section
- Test with different view count ranges (thousands, millions) to verify formatting
- Test with ads that have no videoUrl or non-YouTube videos to ensure no errors
- Check browser console for any TypeScript or runtime errors

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm db:generate` - Generate database migration for views column
- `pnpm db:push` - Apply migration to add views column to ad_creatives table
- `pnpm tsc --noEmit` - Type-check the entire codebase to ensure no TypeScript errors
- `pnpm build` - Build the Next.js application to verify no build errors
- `pnpm dev` - Start development server and manually test the feature in the browser

## Notes

### YouTube Data API v3 Statistics
- The YouTube Data API provides view count in the `statistics` part
- View count is returned as a string and must be parsed to integer
- View count represents the total number of times the video has been viewed
- This is different from impressions, which represent ad serving metrics from Google Ads

### Database Considerations
- The `views` column is nullable since not all ads are YouTube videos
- View counts should be updated periodically when re-scraping ads
- Consider adding a `views_updated_at` timestamp column in future iterations

### API Rate Limits
- YouTube Data API has quota limits (10,000 units/day by default)
- Each `videos.list` call with `statistics` part costs 1 unit
- Current implementation fetches metadata on-demand in the UI
- Consider caching view counts in the database to reduce API calls

### Number Formatting
- View counts can range from 0 to billions
- Use K (thousand), M (million), B (billion) suffixes for readability
- Remove trailing .0 decimals (e.g., "1M" not "1.0M")
- Show full number for values under 1,000

### UI/UX Considerations
- View count should be clearly labeled as "YouTube Views" to distinguish from ad impressions
- Position view count near other video metadata (publication date, duration)
- Use the Eye icon consistently with impressions display for visual coherence
- Only display view count when available (graceful degradation)

### Testing Checklist
- [ ] Database migration creates `views` column successfully
- [ ] TypeScript compilation passes with no errors
- [ ] YouTube API returns viewCount in response
- [ ] AdCard displays view count for YouTube video ads
- [ ] AdDetailDialog displays view count in Information section
- [ ] Number formatting works correctly (K, M, B suffixes)
- [ ] Non-YouTube ads don't cause errors or display view count
- [ ] Build process completes successfully
- [ ] No console errors in browser developer tools
