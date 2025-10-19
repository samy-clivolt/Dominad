# Chore: Create Repair Script for Missing YouTube Video Titles

## Chore Description
The `ad_variations` table contains entries with `headline = "Untitled Ad"` and empty `description` fields. These variations are linked to `ad_creatives` that have valid `video_url` fields (YouTube watch URLs), but the YouTube metadata fetch failed during the original scrape. This script will repair these entries by fetching the actual YouTube video title and description from the YouTube Data API and updating the database records.

The script must be idempotent (safe to run multiple times) and provide detailed progress logging with summary statistics.

## Relevant Files
Use these files to resolve the chore:

- **src/lib/dashboard/youtube-utils.ts** - Contains `extractYouTubeVideoId()` function for parsing YouTube URLs
- **src/lib/db/repositories/ad-variations.ts** - Repository with `getById()` and database update methods for ad_variations table
- **src/lib/db/repositories/ad-creatives.ts** - Repository with `getByCreativeId()` for fetching creative data including video_url
- **src/lib/db/schema.ts** - Database schema definitions for `ad_creatives` and `ad_variations` tables
- **src/lib/db/client.ts** - Database client initialization with `db` instance and `testConnection()` function
- **src/lib/logger.ts** - Logger instance for structured logging throughout the script
- **package.json** - Contains script execution pattern using `tsx` for TypeScript execution

### New Files
- **scripts/repair-untitled-ads.ts** - New standalone repair script that will find and fix untitled YouTube video ads

## Step by Step Tasks

### Step 1: Create the repair script file structure
- Create `scripts/repair-untitled-ads.ts` as a standalone TypeScript executable
- Add shebang `#!/usr/bin/env tsx` at the top for direct execution
- Import necessary dependencies:
  - Database client from `src/lib/db/client.ts`
  - Schema types (`adCreatives`, `adVariations`, `AdCreative`, `AdVariation`) from `src/lib/db/schema.ts`
  - YouTube utility `extractYouTubeVideoId()` from `src/lib/dashboard/youtube-utils.ts`
  - Logger from `src/lib/logger.ts`
  - Drizzle ORM operators (`eq`, `and`, `isNotNull`) from `drizzle-orm`
- Set up main async function with proper error handling and process exit codes

### Step 2: Implement database query to find untitled ads
- Query the database using Drizzle ORM to join `ad_variations` with `ad_creatives`
- Filter criteria:
  - `ad_variations.headline = "Untitled Ad"`
  - `ad_variations.description = ""` (empty string)
  - `ad_creatives.video_url IS NOT NULL` (creative has a YouTube URL)
- Use Drizzle's `.select()` with `.leftJoin()` to get both variation and creative data
- Return an array of objects containing: `variation.id`, `variation.headline`, `variation.description`, `creative.video_url`
- Log the count of found variations to repair

### Step 3: Create YouTube API fetch function
- Create a function `fetchYouTubeMetadata(videoId: string)` that calls the YouTube Data API v3 directly
- Build the API URL: `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet&key=${apiKey}`
- Use native `fetch()` for the HTTP request (not Next.js API route)
- Extract `title` and `description` from `response.items[0].snippet`
- Handle errors gracefully:
  - Return `null` if video not found (404)
  - Return `null` if video is private/deleted
  - Return `null` if API key is missing or invalid
  - Log warnings for each failure case
- Return object: `{ title: string, description: string }` or `null`

### Step 4: Implement variation update logic
- Create a function `updateVariation(variationId: string, title: string, description: string)`
- Use Drizzle ORM's `.update(adVariations)` method
- Set `headline = title` and `description = description`
- Set `updatedAt = new Date().toISOString()`
- Use `.where(eq(adVariations.id, variationId))`
- Return the updated variation using `.returning()`
- Log success for each update with variation ID and new title

### Step 5: Create main repair loop with progress tracking
- Initialize counters: `totalProcessed = 0`, `successfulUpdates = 0`, `failures = 0`, `skipped = 0`
- Loop through each variation found in Step 2:
  - Extract video ID from `creative.video_url` using `extractYouTubeVideoId()`
  - If video ID is invalid, increment `skipped` counter and log warning
  - Fetch YouTube metadata using function from Step 3
  - If metadata is null, increment `failures` counter and log error
  - If metadata is valid, update the variation using function from Step 4
  - If update succeeds, increment `successfulUpdates` counter
  - If update fails, increment `failures` counter and log error
  - Increment `totalProcessed` counter
  - Log progress every 10 variations (e.g., "Processed 10/50 variations...")

### Step 6: Add idempotency and safety checks
- Before running repairs, verify `YOUTUBE_API_KEY` environment variable is set
- Exit with error code 1 if API key is missing
- Test database connection using `testConnection()` before starting
- Exit with error code 1 if database connection fails
- Add a check to skip variations that already have non-"Untitled Ad" headlines (in case script is run multiple times)
- Log a message if a variation was skipped because it was already repaired

### Step 7: Implement summary statistics and logging
- After the main loop completes, log a comprehensive summary:
  - Total variations found with "Untitled Ad"
  - Total processed
  - Successful updates (with percentage)
  - Failures (with percentage)
  - Skipped (with reasons)
- Log execution time (track start and end timestamps)
- Use logger.info() for success messages and logger.error() for failures
- Exit with code 0 if all or most succeeded, exit with code 1 if critical failures occurred

### Step 8: Add script to package.json
- Add a new script entry in `package.json` under `"scripts"`:
  - `"db:repair-untitled": "tsx scripts/repair-untitled-ads.ts"`
- This allows running via `pnpm db:repair-untitled`
- Document the command in the script's header comment

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compilation with no type errors
- `pnpm db:repair-untitled` - Execute the repair script and verify it runs successfully with proper logging
- Manually verify in database that variations with "Untitled Ad" have been updated with YouTube video titles
- `pnpm build` - Ensure the Next.js application builds successfully without errors

## Notes
- The script must fetch YouTube metadata directly from the YouTube Data API v3, not via the internal Next.js API route (`/api/youtube/thumbnail`), because the script runs outside the Next.js request context
- The YouTube Data API v3 endpoint returns `snippet.title` and `snippet.description` which are the video's title and description
- Ensure `YOUTUBE_API_KEY` is set in `.env` file before running the script
- The script should handle API rate limits gracefully (log and skip if quota is exceeded)
- Consider adding a delay between API requests if processing large batches (e.g., 100ms delay) to avoid hitting rate limits
- The YouTube Data API has a default quota of 10,000 units per day. Each video fetch costs 1 unit, so this is sufficient for most repair operations
- For future enhancements, consider adding a `--dry-run` flag to preview changes without applying them
