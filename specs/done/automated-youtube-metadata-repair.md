# Chore: Automated YouTube Metadata Repair for Untitled Ads

## Chore Description
The `ad_variations` table contains entries with `headline = "Untitled Ad"` and empty `description` fields when the Apify scraper returns variations without headline/description data. This happens commonly with YouTube video ads where Apify doesn't extract the video metadata.

This chore creates both:
1. **Automatic repair** - Integrated into the scrape workflow to fix untitled ads immediately after saving
2. **Manual repair script** - For fixing historical data and one-off repairs

Both will share a common utility function for fetching YouTube metadata from the YouTube Data API v3.

## Relevant Files
Use these files to resolve the chore:

- **src/lib/dashboard/youtube-utils.ts** - Contains `extractYouTubeVideoId()` and will host the new shared `fetchYouTubeMetadataFromAPI()` function
- **src/lib/db/repositories/ad-variations.ts** - Repository for querying and updating ad_variations records
- **src/lib/db/repositories/ad-creatives.ts** - Repository for querying ad_creatives with video_url
- **src/lib/db/schema.ts** - Database schema definitions
- **src/lib/db/client.ts** - Database client and connection utilities
- **src/lib/logger.ts** - Logger for structured logging
- **src/app/api/scrape-google-ads/route.ts** - Scraping API route where automatic repair will be integrated (after line 254)
- **package.json** - Script definitions

### New Files
- **src/lib/dashboard/youtube-metadata-repair.ts** - New shared utility module with repair logic
- **scripts/repair-untitled-ads.ts** - Standalone manual repair script

## Step by Step Tasks

### Step 1: Create shared YouTube metadata fetcher
- Create new function `fetchYouTubeMetadataFromAPI(videoId: string)` in `src/lib/dashboard/youtube-utils.ts`
- This function calls YouTube Data API v3 directly (not the Next.js API route)
- Build API URL: `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,contentDetails&key=${apiKey}`
- Fetch parts: `snippet` (title, description, publishedAt) and `contentDetails` (duration, dimension)
- Return interface:
  ```typescript
  interface YouTubeMetadataResult {
    success: boolean;
    title?: string;
    description?: string;
    publishedAt?: string;
    duration?: string;
    error?: string;
  }
  ```
- Handle errors gracefully:
  - Check if `YOUTUBE_API_KEY` environment variable exists
  - Return `{ success: false, error: 'API key not configured' }` if missing
  - Return `{ success: false, error: 'Video not found' }` if API returns 404
  - Return `{ success: false, error: 'Video unavailable' }` if video is private/deleted
  - Log all errors with logger.warn()
- Return `{ success: true, title, description, publishedAt, duration }` on success

### Step 2: Create shared repair utility module
- Create `src/lib/dashboard/youtube-metadata-repair.ts` with reusable repair functions
- Export interface `RepairResult`:
  ```typescript
  interface RepairResult {
    variationId: string;
    status: 'success' | 'failed' | 'skipped';
    reason?: string;
    newTitle?: string;
  }
  ```
- Create function `repairSingleVariation(variationId: string, creativeId: string): Promise<RepairResult>`
  - Fetch the creative using `creativesRepository.getByCreativeId(creativeId)`
  - Extract video ID from `creative.videoUrl` using `extractYouTubeVideoId()`
  - If no valid video ID, return `{ status: 'skipped', reason: 'No valid video URL' }`
  - Call `fetchYouTubeMetadataFromAPI(videoId)`
  - If fetch fails, return `{ status: 'failed', reason: metadata.error }`
  - Update variation using Drizzle ORM:
    ```typescript
    await db.update(adVariations)
      .set({
        headline: metadata.title,
        description: metadata.description || '',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(adVariations.id, variationId))
    ```
  - Return `{ status: 'success', newTitle: metadata.title }`
- Create function `findUntitledVariations(): Promise<Array<{ variationId: string, creativeId: string }>>`
  - Query database with Drizzle ORM join:
    ```typescript
    const results = await db
      .select({
        variationId: adVariations.id,
        creativeId: adCreatives.id,
        headline: adVariations.headline,
        videoUrl: adCreatives.videoUrl,
      })
      .from(adVariations)
      .leftJoin(adCreatives, eq(adVariations.creativeId, adCreatives.id))
      .where(
        and(
          eq(adVariations.headline, 'Untitled Ad'),
          isNotNull(adCreatives.videoUrl)
        )
      )
    ```
  - Return array of `{ variationId, creativeId }`
- Create function `repairUntitledVariations(variationIds?: string[]): Promise<RepairSummary>`
  - If `variationIds` provided, repair only those specific variations
  - Otherwise, find all untitled variations using `findUntitledVariations()`
  - Loop through and repair each using `repairSingleVariation()`
  - Track statistics: `totalProcessed`, `successful`, `failed`, `skipped`
  - Return summary object:
    ```typescript
    interface RepairSummary {
      totalProcessed: number;
      successful: number;
      failed: number;
      skipped: number;
      results: RepairResult[];
    }
    ```
  - Log progress every 10 variations

### Step 3: Integrate automatic repair into scrape API route
- In `src/app/api/scrape-google-ads/route.ts`, after line 254 (after all creatives are saved)
- Add automatic repair step before returning the response
- Import the repair utility: `import { repairUntitledVariations } from '@/lib/dashboard/youtube-metadata-repair'`
- After the main save loop completes, add:
  ```typescript
  // Automatic repair for variations with "Untitled Ad"
  if (savedVariationsCount > 0) {
    logger.info('Starting automatic repair for untitled variations', {
      totalVariations: savedVariationsCount,
    });

    try {
      // Find and repair variations that were just saved with "Untitled Ad"
      const repairSummary = await repairUntitledVariations();

      logger.info('Automatic repair completed', {
        ...repairSummary,
      });
    } catch (repairError) {
      // Log but don't fail the entire scrape operation
      logger.warn('Automatic repair failed, but scrape was successful', {
        error: repairError,
        errorMessage: repairError instanceof Error ? repairError.message : 'Unknown error',
      });
    }
  }
  ```
- This ensures newly scraped ads with "Untitled Ad" are automatically repaired

### Step 4: Create manual repair script
- Create `scripts/repair-untitled-ads.ts` as a standalone TypeScript executable
- Add shebang `#!/usr/bin/env tsx` at the top
- Import dependencies:
  ```typescript
  import { repairUntitledVariations } from '../src/lib/dashboard/youtube-metadata-repair';
  import { testConnection } from '../src/lib/db/client';
  import { logger } from '../src/lib/logger';
  ```
- Create main async function:
  ```typescript
  async function main() {
    try {
      logger.info('=== Manual Repair Script Started ===');

      // Test database connection
      const connected = await testConnection();
      if (!connected) {
        logger.error('Database connection failed');
        process.exit(1);
      }

      // Check for YouTube API key
      if (!process.env.YOUTUBE_API_KEY) {
        logger.error('YOUTUBE_API_KEY environment variable is not set');
        logger.info('Add YOUTUBE_API_KEY to your .env file to enable YouTube metadata fetching');
        process.exit(1);
      }

      // Run the repair
      const startTime = Date.now();
      const summary = await repairUntitledVariations();
      const duration = Date.now() - startTime;

      // Log comprehensive summary
      logger.info('=== Repair Completed Successfully ===');
      logger.info('Summary:', {
        totalProcessed: summary.totalProcessed,
        successful: summary.successful,
        failed: summary.failed,
        skipped: summary.skipped,
        successRate: `${((summary.successful / summary.totalProcessed) * 100).toFixed(1)}%`,
        duration: `${(duration / 1000).toFixed(2)}s`,
      });

      // Log individual failures for debugging
      const failures = summary.results.filter(r => r.status === 'failed');
      if (failures.length > 0) {
        logger.warn('Failed repairs:', {
          count: failures.length,
          reasons: failures.map(f => ({ id: f.variationId, reason: f.reason })),
        });
      }

      process.exit(0);
    } catch (error) {
      logger.error('Repair script failed', {
        error,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });
      process.exit(1);
    }
  }

  main();
  ```
- The script uses the shared repair utility, so all logic is centralized

### Step 5: Add rate limiting and delays
- In `src/lib/dashboard/youtube-metadata-repair.ts`, add delay between API calls
- Create utility function:
  ```typescript
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  ```
- In `repairUntitledVariations()`, add 100ms delay between repairs:
  ```typescript
  for (const item of variations) {
    const result = await repairSingleVariation(item.variationId, item.creativeId);
    results.push(result);

    // Rate limiting: wait 100ms between API calls
    await delay(100);
  }
  ```
- This prevents hitting YouTube API rate limits (default quota: 10,000 units/day)
- Log a warning if more than 100 variations need repair (quota concerns)

### Step 6: Add error handling and logging
- In `repairSingleVariation()`, wrap all operations in try-catch
- Catch database errors separately from API errors
- Log detailed context for each failure:
  ```typescript
  logger.error('Failed to repair variation', {
    variationId,
    creativeId,
    videoId,
    error,
    errorMessage: error instanceof Error ? error.message : 'Unknown',
  });
  ```
- In the scrape API route, ensure repair failures don't break the scrape response
- Use `logger.warn()` for repair failures (not `logger.error()`) since scrape succeeded

### Step 7: Update package.json script (already done)
- Script already added: `"db:repair-untitled": "tsx scripts/repair-untitled-ads.ts"`
- Document usage in script header comments

### Step 8: Add configuration and environment validation
- Update `.env.example` with clear documentation:
  ```
  # YouTube Data API v3 Key (required for automatic YouTube metadata fetching)
  # Get your API key from: https://console.cloud.google.com/apis/credentials
  # This is used to fetch video titles/descriptions for YouTube ads
  YOUTUBE_API_KEY=your_youtube_api_key_here
  ```
- Add validation check in `fetchYouTubeMetadataFromAPI()` to warn if key is missing
- Add graceful degradation: if YouTube API key is not set, log a warning but continue (fallback to "Untitled Ad")

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compilation succeeds with no type errors
- `pnpm build` - Ensure Next.js application builds successfully
- `pnpm db:repair-untitled` - Run manual repair script and verify it executes with proper logging
- Test automatic repair by triggering a scrape via the API endpoint and verifying logs show repair execution
- Manually check database to confirm variations with "Untitled Ad" are updated with actual YouTube titles

## Notes

### YouTube API Considerations
- The YouTube Data API v3 has a daily quota of 10,000 units (each video fetch = 1 unit)
- This is sufficient for most use cases (can repair 10,000 videos per day)
- Consider adding a batch mode for large repairs (repair in chunks over multiple days)
- API key should be restricted to YouTube Data API v3 only (security best practice)

### Automatic vs Manual Repair
- **Automatic repair** runs during scrapes and fixes new data immediately
- **Manual script** is for:
  - Fixing historical data that was scraped before this feature existed
  - Re-running repairs if YouTube API was unavailable during initial scrape
  - Debugging and testing repair logic

### Graceful Degradation
- If `YOUTUBE_API_KEY` is not set:
  - Automatic repair logs a warning but doesn't fail the scrape
  - Manual script exits with clear error message
  - Ads are still saved with "Untitled Ad" (better than losing data)
- If YouTube API returns errors (rate limit, video deleted):
  - Log the failure but continue processing other variations
  - Track failure reasons in the summary

### Future Enhancements
- Add retry logic for transient API failures (network errors, timeouts)
- Cache YouTube metadata to avoid redundant API calls
- Add a `--dry-run` flag to the manual script for previewing changes
- Create a background job to periodically check for and repair untitled ads
- Add metrics/monitoring for repair success rates
