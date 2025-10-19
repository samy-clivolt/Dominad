# Chore: Enhance AdTimeline YouTube Thumbnails and Display Data

## Chore Description
The thumbnail functionality in `AdTimeline.tsx` is not working properly for YouTube video ads. This chore involves implementing YouTube Data API v3 integration to fetch high-quality thumbnails and display additional video ad information in the AdTimeline cards.

Specifically, we need to:
1. Integrate YouTube Data API v3 to fetch thumbnails dynamically
2. Display the ad title (headline from variations field)
3. Display the publication date (firstShown from regionStats field)
4. Display impression counts (impressions from regionStats field)
5. Filter ads to only show YouTube videos that have complete variation data (clickUrl, description, headline, videoUrl)

## Relevant Files
Use these files to resolve the chore:

- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** - Main component displaying the ad timeline grid with filters and pagination. This is where we'll add the filtering logic for complete variation data.

- **`src/components/dashboard/competitor-detail/AdCard.tsx`** - Individual ad card component that displays thumbnails and ad information. This is where we'll enhance the display to show headline, firstShown date, and impressions data.

- **`src/lib/dashboard/types.ts`** - Contains the `Ad` interface definition. We may need to extend this to include raw variation and regionStats data from Apify if not already present.

- **`src/lib/dashboard/apify-transformer.ts`** - Transforms Apify API responses into Ad objects. This is where we'll add metadata fields (variations, regionStats) to preserve raw data needed for filtering and display.

- **`src/lib/dashboard/youtube-utils.ts`** - Existing YouTube utility functions for extracting video IDs and generating thumbnail URLs. We'll add YouTube Data API integration here.

- **`.env.example`** - Environment configuration file. We'll add `YOUTUBE_API_KEY` here for the YouTube Data API v3.

### New Files

- **`src/app/api/youtube/thumbnail/route.ts`** - New API route to fetch YouTube video metadata (thumbnail URL, title, published date) using YouTube Data API v3. This server-side endpoint will handle API key security and caching.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Add YouTube API Key to Environment Configuration
- Add `YOUTUBE_API_KEY=` to `.env.example` file with a comment explaining it's for YouTube Data API v3
- Document in the comment that this key is needed for fetching high-quality thumbnails and video metadata

### 2. Extend Ad Type Interface with Raw Metadata
- Open `src/lib/dashboard/types.ts`
- Add optional fields to the `Ad` interface to preserve raw Apify data:
  - `variations?: ApifyVariation[]` - Array of ad variations with headline, description, clickUrl, videoUrl
  - `regionStats?: ApifyRegionStat[]` - Array of regional statistics with firstShown, lastShown, impressions
- These fields will store the raw Apify data needed for filtering and display

### 3. Update Apify Transformer to Preserve Raw Metadata
- Open `src/lib/dashboard/apify-transformer.ts`
- Modify the `transformApifyCreativeToAds` function to include the raw `variations` and `regionStats` in each returned Ad object
- Map the entire `creative.variations` array to the `variations` field
- Map the entire `creative.regionStats` array to the `regionStats` field
- This preserves all necessary data for filtering and display without data loss

### 4. Create YouTube Data API Integration
- Create new file `src/app/api/youtube/thumbnail/route.ts`
- Implement a GET endpoint that accepts `videoId` as a query parameter
- Use the YouTube Data API v3 endpoint: `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet&key=${apiKey}`
- Extract and return:
  - `thumbnailUrl`: High quality thumbnail from `snippet.thumbnails.high.url` (fallback to maxresdefault if available)
  - `title`: Video title from `snippet.title`
  - `publishedAt`: Publication date from `snippet.publishedAt`
- Add error handling for missing API key, invalid video IDs, and API failures
- Return JSON response with `{ success: boolean, thumbnailUrl?: string, title?: string, publishedAt?: string, error?: string }`

### 5. Add Client-Side YouTube API Fetching Utility
- Open `src/lib/dashboard/youtube-utils.ts`
- Add new function `fetchYouTubeVideoMetadata(videoId: string)` that:
  - Calls the internal API route `/api/youtube/thumbnail?videoId=${videoId}`
  - Returns the parsed JSON response with thumbnail URL and metadata
  - Handles errors gracefully with fallback to existing thumbnail generation logic
- This function will be used by AdCard components to fetch dynamic thumbnails

### 6. Filter Ads in AdTimeline to Show Only Complete YouTube Video Ads
- Open `src/components/dashboard/competitor-detail/AdTimeline.tsx`
- In the `filteredAds` useMemo block, add filtering logic BEFORE other filters to ensure we only process complete YouTube video ads
- Filter to keep ads that meet ALL these criteria:
  - `ad.platform === 'YouTube'`
  - `ad.adType === 'video'`
  - `ad.variations` exists and has at least one variation
  - First variation has all required fields: `clickUrl`, `description`, `headline`, `videoUrl`
- Add a console warning if ads are filtered out due to incomplete data (for debugging purposes)

### 7. Enhance AdCard to Display YouTube Thumbnail and Additional Data
- Open `src/components/dashboard/competitor-detail/AdCard.tsx`
- Add state for YouTube metadata: `const [youtubeMetadata, setYoutubeMetadata] = useState<{thumbnailUrl?: string, title?: string, publishedAt?: string}>({})`
- Add useEffect to fetch YouTube metadata when the ad has a videoUrl:
  - Extract videoId from `ad.videoUrl` using `extractYouTubeVideoId()`
  - Call `fetchYouTubeVideoMetadata(videoId)`
  - Update state with the fetched metadata
  - Handle loading and error states gracefully
- Update the thumbnail image `src` to use `youtubeMetadata.thumbnailUrl` if available, fallback to `ad.imageUrl`
- Display the ad headline from `ad.variations[0].headline` (with fallback to `ad.title`)
- Display the publication date from `ad.regionStats[0].firstShown` formatted as a readable date (e.g., "Published: Jan 15, 2024")
- Display the impression count:
  - Calculate total impressions across all regions in `ad.regionStats`
  - Sum `impressions.lowerBound` and `impressions.upperBound` across regions
  - Display as a range: "1K-5K impressions" (use number formatting utility)
  - Handle missing impression data gracefully with "No impression data" message

### 8. Add Number Formatting Utility for Impressions Display
- Open `src/lib/dashboard/utils.ts`
- Add new function `formatImpressionRange(lowerBound?: number, upperBound?: number): string`
- Format numbers with K/M suffixes (e.g., 1000 → 1K, 1500000 → 1.5M)
- Return formatted string like "1K-5K" or "No data" if bounds are undefined
- This will be used in AdCard to display impression counts cleanly

### 9. Update AdCard Layout to Accommodate New Data
- In `src/components/dashboard/competitor-detail/AdCard.tsx`, update the CardContent section:
- Add a new section below the description that displays:
  - **Headline**: Display variation headline in bold
  - **Published**: Display firstShown date formatted with relative time (e.g., "3 months ago")
  - **Impressions**: Display formatted impression range with an icon
- Ensure the layout remains responsive and doesn't overflow on mobile devices
- Use appropriate Lucide icons for visual clarity (e.g., `Calendar` for date, `Eye` for impressions)

### 10. Update Database Repository to Include Raw Metadata Fields
- Open `src/lib/db/repositories/ads.ts`
- Ensure the repository methods handle the new optional `variations` and `regionStats` JSON fields
- Update the `create` and `createMany` methods to properly serialize these fields as JSON
- Update the `findByCompetitorId` method to properly deserialize these JSON fields

### 11. Run TypeScript Compilation and Fix Type Errors
- Run `pnpm tsc --noEmit` to check for TypeScript errors
- Fix any type mismatches related to the new fields in Ad interface
- Ensure all imports are correct and types are properly inferred
- Pay special attention to the JSON serialization/deserialization of variations and regionStats

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compilation with no errors
- `pnpm build` - Build the Next.js application to ensure no build-time errors
- `pnpm lint` - Run ESLint to ensure code quality standards are met

## Notes

### YouTube Data API v3 Setup
- Users need to obtain a YouTube Data API key from Google Cloud Console
- Enable the YouTube Data API v3 in their Google Cloud project
- Add the API key to their `.env` file as `YOUTUBE_API_KEY`
- API has daily quota limits (10,000 units/day by default), each video metadata request costs 1 unit

### Fallback Strategy
- If YouTube API key is not configured, fall back to existing thumbnail generation using `generateYouTubeThumbnailUrl()`
- If API request fails, gracefully degrade to show existing data without breaking the UI
- Always show some thumbnail even if high-quality fetch fails

### Data Filtering Impact
- Filtering for complete variation data ensures we only show ads with all necessary information
- This may reduce the number of displayed ads in the timeline
- Users should be informed via console logs if ads are filtered out due to incomplete data

### Performance Considerations
- YouTube API requests are made client-side in AdCard components
- Consider implementing a cache mechanism (localStorage or React Context) to avoid redundant API calls for the same videoId
- Each AdCard independently fetches its thumbnail, so pagination helps limit concurrent requests
- API route can implement server-side caching to reduce YouTube API quota usage

### Database Schema Update
- If the `variations` and `regionStats` fields are not already in the database schema, a migration may be needed
- Check `src/lib/db/schema.ts` to see if these JSON fields exist in the `ads` table
- If not present, add them as optional JSON text fields and run `pnpm db:generate` and `pnpm db:push`
