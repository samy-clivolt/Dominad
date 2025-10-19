# Chore: Filter YouTube Ads by Valid videoUrl

## Chore Description
For some YouTube ads scraped via Apify, the `videoUrl` field may be `NULL` or not contain a valid YouTube watch URL (`youtube.com/watch`). This happens when ads are displayed on platforms like Google Play that showcase YouTube ads without providing the actual YouTube video link.

When the `videoUrl` is missing or invalid, we cannot fetch the video title from YouTube's API, resulting in ads with "Untitled Ad" as the headline and empty descriptions. This creates poor data quality in the database and UI.

**Solution:** Filter out ads during the Apify transformation process that don't have a valid YouTube watch URL in the `videoUrl` field. This ensures we only process and store ads where we can fetch complete metadata including video titles.

## Relevant Files
Use these files to resolve the chore:

### Existing Files

- **`src/lib/dashboard/apify-transformer.ts`** (Lines 1-501)
  - Contains `transformApifyCreative()` and `transformApifyCreativeToAds()` functions
  - Currently validates format is VIDEO but doesn't validate videoUrl presence
  - Needs additional filtering logic to check if videoUrl contains "youtube.com/watch"
  - Uses `isYouTubeUrl()` and `extractYouTubeVideoId()` utilities but doesn't skip ads with missing videoUrls

- **`src/lib/dashboard/youtube-utils.ts`** (Lines 1-151)
  - Contains utility functions for YouTube URL validation and parsing
  - `isYouTubeUrl()` checks if a URL is a YouTube URL
  - `extractYouTubeVideoId()` extracts video ID from various YouTube URL formats
  - May need a new helper function `isYouTubeWatchUrl()` to specifically validate watch URLs

- **`src/app/api/scrape-google-ads/route.ts`** (Lines 164-175)
  - Calls `transformApifyResponseToNormalizedSchema()` to transform Apify data
  - Logs transformed data statistics
  - No changes required but will benefit from filtered data

- **`src/lib/db/schema.ts`** (Lines 92)
  - `adCreatives.videoUrl` is defined as `text("video_url")` (nullable)
  - Schema is correct - no changes needed

### Files to Review for Testing

- **`src/components/dashboard/competitor-detail/AdCard.tsx`** (Lines 22-45)
  - Depends on `ad.videoUrl` to fetch YouTube metadata
  - Will benefit from filtered data with guaranteed valid videoUrls

- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** (Lines 1-262)
  - Displays ads in timeline view
  - Will benefit from not showing incomplete ads

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Add YouTube Watch URL Validation Function
- Open `src/lib/dashboard/youtube-utils.ts`
- Add a new exported function `isYouTubeWatchUrl(url: string): boolean`
- This function should return `true` only if the URL is a valid YouTube URL AND contains a valid video ID
- Use existing `isYouTubeUrl()` and `extractYouTubeVideoId()` functions internally
- Add JSDoc comments explaining the function validates specifically watch URLs with video IDs

### Step 2: Filter Ads Without Valid YouTube Watch URLs in Legacy Transform
- Open `src/lib/dashboard/apify-transformer.ts`
- Locate the `transformApifyCreativeToAds()` function (starts at line 169)
- After the VIDEO format check (line 174-180), add a new validation block:
  - Check if the first variation's `videoUrl` exists
  - Use the new `isYouTubeWatchUrl()` function to validate it
  - If validation fails, log a warning with creative ID and return empty array (same as non-video format)
  - Include details like `creativeId`, `videoUrl`, and reason in console.warn()

### Step 3: Filter Ads Without Valid YouTube Watch URLs in Normalized Transform
- In the same file `src/lib/dashboard/apify-transformer.ts`
- Locate the `transformApifyCreative()` function (starts at line 327)
- After the VIDEO format check (line 332-338), add the same validation block as Step 2:
  - Check if the first variation's `videoUrl` exists
  - Use the new `isYouTubeWatchUrl()` function to validate it
  - If validation fails, log a warning and throw an error (consistent with format validation)
  - Include details like `creativeId`, `videoUrl`, and reason in console.warn()

### Step 4: Verify Error Handling in Response Transformers
- In `src/lib/dashboard/apify-transformer.ts`
- Review `transformApifyResponseToAds()` (line 275) and `transformApifyResponseToNormalizedSchema()` (line 470)
- Confirm both functions have try-catch blocks that continue processing other creatives when one fails
- Both functions already handle errors correctly - no changes needed

### Step 5: Update Console Logging for Better Debugging
- In `src/lib/dashboard/apify-transformer.ts`
- Locate the console.info call at line 204-209 (inside `transformApifyCreativeToAds`)
- This already logs extracted YouTube video data - no changes needed
- Locate similar console.info at line 360-364 (inside `transformApifyCreative`)
- This already logs extracted YouTube video data - no changes needed
- The new console.warn statements added in Steps 2 and 3 will provide sufficient debugging info

### Step 6: Test with TypeScript Compilation
- Run TypeScript compiler to check for type errors
- Ensure the new validation doesn't break existing type contracts
- Fix any type errors that may arise

### Step 7: Test with Sample Apify Data
- Use existing Apify scraper integration to test with real data
- Verify ads with missing videoUrl are filtered out correctly
- Check console logs for warning messages about filtered ads
- Confirm only ads with valid YouTube watch URLs are saved to database

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Run TypeScript compiler to validate types with zero errors
- `pnpm build` - Build the application to ensure no build errors
- `pnpm db:push` - Ensure database schema is up to date (no changes expected)

## Notes

### Why Filter at Transform Level?
- Filtering at the transformation level (before database insertion) is the cleanest approach
- It prevents incomplete data from ever reaching the database
- It's more efficient than post-processing or database-level filtering
- Error handling is already in place to gracefully skip problematic ads

### Impact on Existing Data
- Existing ads in the database with NULL videoUrl will remain unchanged
- This chore only affects newly scraped ads going forward
- If cleanup of existing incomplete ads is needed, a separate migration script can be written

### YouTube URL Format Specificity
- We specifically check for "youtube.com/watch" URLs because these are the only ones we can fetch metadata for
- Other YouTube URL formats (youtu.be, embed, etc.) are technically valid but may not provide the same metadata access
- The `extractYouTubeVideoId()` function already handles various YouTube URL formats, so we rely on it to extract video IDs
- If a URL doesn't contain a valid extractable video ID, it's considered invalid

### Expected Behavior Changes
- Apify scrapes may return fewer ads after this change (only those with valid YouTube video URLs)
- Console will show warning messages for filtered ads (this is expected and helpful for debugging)
- The `/api/scrape-google-ads` endpoint will return accurate counts of successful vs filtered creatives
- UI components like AdCard and AdTimeline will only display ads with complete metadata
