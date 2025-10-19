# Chore: Fix Apify Transformer to Handle Missing Impressions Data and Add Video Download Support

## Chore Description
The Apify transformer (`src/lib/dashboard/apify-transformer.ts`) currently crashes when processing VIDEO format creatives due to incomplete region statistics data from the Apify API. Specifically, the code assumes that all `regionStats` entries have valid `impressions` data when calculating total impression bounds (lines 169-176), but some entries have missing or invalid impressions fields, particularly for video ads. This causes transformation failures for approximately 40% of video creatives (8/10 succeed, should be 10/10).

Additionally, VIDEO format ads require special handling to download and serve video content from YouTube preview URLs, which is currently not implemented.

This chore addresses two main issues:
1. **Data resilience**: Add validation for missing impressions data in `regionStats` to prevent crashes
2. **Video support**: Implement video download functionality for VIDEO format ads using `yt-dlp`

## Relevant Files
Use these files to resolve the chore:

- **`src/lib/dashboard/apify-transformer.ts`** (lines 169-176)
  - Contains the impressions calculation logic that crashes on missing data
  - Already has a pattern for handling missing `surfaceServingStats` (lines 89-95) that should be replicated for impressions
  - Transforms Apify creative data into internal Ad format
  - Needs validation checks before accessing `stat.impressions.lowerBound` and `stat.impressions.upperBound`

- **`src/app/api/scrape-google-ads/route.ts`**
  - API route that orchestrates the Apify actor call and data transformation
  - Calls `transformApifyResponseToAds()` from the transformer
  - May need to handle video download orchestration after transformation
  - Already has error handling and logging infrastructure

- **`src/components/dashboard/competitor-detail/AdCard.tsx`**
  - Displays individual ad cards in the UI
  - Currently renders images using `<img>` tag (lines 24-31)
  - Needs to handle video playback for ads with `adType: 'video'`
  - Should display `<video>` element for video ads instead of `<img>`

- **`src/lib/dashboard/types.ts`**
  - Defines the `Ad` interface and related types
  - Already has `adType` field (line 116) that can be "video"
  - May need to add `videoUrl` or update `imageUrl` documentation for video ads

- **`package.json`**
  - Contains project dependencies
  - May need to add video processing libraries if using Node.js approach
  - Note: `yt-dlp` is a Python CLI tool, so may require system installation

- **`src/lib/logger.ts`**
  - Structured logging utility using Pino
  - Should be used for warning logs when skipping regions with missing impressions
  - Already imported and used in the API route

### New Files

- **`public/videos/.gitkeep`**
  - Create a directory for storing downloaded video files
  - Videos will be served as static assets from Next.js public directory
  - Keep `.gitkeep` to ensure directory exists in version control

- **`src/lib/dashboard/video-downloader.ts`**
  - New utility module for downloading videos from YouTube URLs
  - Will use `yt-dlp` via child process execution
  - Handles video download, storage, and cleanup
  - Returns local video path for serving

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Fix Missing Impressions Data Validation

- **Read** `src/lib/dashboard/apify-transformer.ts` to understand the current implementation
- **Identify** the problematic code at lines 169-176 that calculates `totalLowerBound` and `totalUpperBound`
- **Add validation** to check if `stat.impressions` exists before accessing properties:
  ```typescript
  // Check if impressions data is valid
  if (!stat.impressions || typeof stat.impressions.lowerBound !== 'number' || typeof stat.impressions.upperBound !== 'number') {
    console.warn(`Missing or invalid impressions data for region ${stat.regionCode}`, {
      regionName: stat.regionName,
      creativeId: creative.creativeId,
    });
    return sum; // Skip this region's data
  }
  ```
- **Use the same pattern** already implemented for `surfaceServingStats` validation (lines 89-95)
- **Update** the `reduce()` callbacks to skip regions with missing impressions data
- **Add warning logs** using `console.warn()` to track when regions are skipped
- **Ensure** the function continues processing other regions even when some have missing data

### Step 2: Create Video Download Utility Module

- **Create** new file `src/lib/dashboard/video-downloader.ts`
- **Implement** a video downloader function that:
  - Accepts a YouTube URL and creative ID as parameters
  - Validates the URL is a valid YouTube URL
  - Uses `yt-dlp` via Node.js `child_process.exec` to download the video
  - Saves videos to `public/videos/` with filename format: `{creativeId}.mp4`
  - Returns the public URL path (e.g., `/videos/{creativeId}.mp4`) on success
  - Handles errors gracefully and logs failures using the logger
  - Uses a timeout of 60 seconds to prevent hanging on large files
- **Add type definitions** for the function parameters and return type
- **Include retry logic** for download failures (max 2 retries)
- **Document** the function with JSDoc comments
- **Example signature**:
  ```typescript
  export async function downloadVideoFromYouTube(
    youtubeUrl: string,
    creativeId: string
  ): Promise<{ success: boolean; videoPath?: string; error?: string }>
  ```

### Step 3: Create Public Videos Directory

- **Create** `public/videos/` directory for storing downloaded videos
- **Add** `.gitkeep` file to ensure the directory is tracked in version control
- **Add** `public/videos/*.mp4` to `.gitignore` to avoid committing large video files
- **Verify** the directory structure exists and is accessible

### Step 4: Integrate Video Download in API Route

- **Read** `src/app/api/scrape-google-ads/route.ts` to understand the current flow
- **Import** the video downloader utility: `import { downloadVideoFromYouTube } from '@/lib/dashboard/video-downloader'`
- **After** the `transformApifyResponseToAds()` call (line 135), add video download logic:
  - Filter ads where `adType === 'video'` and `previewUrl` contains 'youtube.com' or 'youtu.be'
  - For each video ad, call `downloadVideoFromYouTube(ad.previewUrl, ad.id)`
  - Update the ad's `imageUrl` field with the returned video path on success
  - Log download status for each video (success/failure)
  - Continue processing even if some video downloads fail
- **Use Promise.allSettled()** to download multiple videos in parallel without blocking
- **Log summary** of video download results (e.g., "Downloaded 7/10 videos successfully")

### Step 5: Update AdCard Component for Video Playback

- **Read** `src/components/dashboard/competitor-detail/AdCard.tsx` to understand current rendering
- **Update** the card header rendering logic (lines 23-41) to check `ad.adType`:
  - If `adType === 'video'` and `imageUrl` exists, render a `<video>` element instead of `<img>`
  - Video element should have controls, muted, loop, and preload="metadata" attributes
  - Keep the same container styling (`aspect-video bg-muted rounded-t-lg overflow-hidden relative`)
  - Apply same error handling with `onError` handler for video load failures
  - Fall back to the gradient placeholder if video fails to load
- **Add** a play icon overlay for video ads to indicate they're playable
- **Update** the badge display to show "video" type prominently

### Step 6: Add System Dependencies Documentation

- **Update** the README.md file to document `yt-dlp` as a system requirement:
  - Add to Prerequisites section
  - Include installation instructions for macOS: `brew install yt-dlp`
  - Include installation instructions for Linux: `pip install yt-dlp` or package manager
  - Include installation instructions for Windows: Download from GitHub releases
  - Explain why it's needed (for video ad downloads)
  - Note that the application will still work without it, but video ads won't download

### Step 7: Update .gitignore for Video Files

- **Read** `.gitignore` to check current patterns
- **Add** `public/videos/*.mp4` pattern to prevent committing downloaded videos
- **Add** `public/videos/*.webm` pattern as backup format
- **Keep** `public/videos/.gitkeep` tracked so directory structure is preserved

### Step 8: Run Validation Commands

- **Execute** all validation commands listed below to ensure zero regressions
- **Fix** any TypeScript errors that arise from the changes
- **Test** the transformation logic with sample data if available
- **Verify** the build completes successfully
- **Check** that all imports are correct and no unused variables exist

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Run ESLint to check code quality and catch any issues
- `pnpm run build` - Build the Next.js application to verify TypeScript compilation and catch type errors
- `npx tsc --noEmit` - Run TypeScript compiler in check mode to verify all types are correct

## Notes

### yt-dlp Installation
- `yt-dlp` is a Python-based command-line tool, not an npm package
- It must be installed on the system where the application runs (development and production)
- For local development, developers should install it via their package manager
- For production deployment (e.g., Vercel, Docker), add it to the build/runtime dependencies
- Alternative approach: Use a Node.js library like `ytdl-core`, but it's less reliable than `yt-dlp`

### Video Storage Considerations
- Downloaded videos are stored in `public/videos/` for static serving via Next.js
- This approach works for development and small-scale production
- For production at scale, consider:
  - Cloud storage (S3, Google Cloud Storage, Cloudflare R2)
  - CDN for video delivery
  - Periodic cleanup of old videos to manage disk space
  - Video transcoding for optimized delivery

### Impressions Validation Pattern
- The existing code already handles missing `surfaceServingStats` correctly (lines 89-95)
- Apply the same defensive programming pattern to `impressions` field
- Always use `console.warn()` instead of `console.error()` since missing data is not critical
- Include context in logs: `regionCode`, `regionName`, `creativeId` for debugging

### Error Handling Philosophy
- Transformation should be resilient and never fail completely due to partial bad data
- Skip invalid regions/entries and continue processing valid ones
- Log all skipped data for debugging and monitoring
- Return partial results rather than throwing errors
- This ensures 100% transformation success rate even with incomplete API data

### Testing Strategy
- Manual testing: Use the `/api/scrape-google-ads` endpoint with a known advertiser ID
- Check console logs for warnings about skipped regions
- Verify video ads download and display correctly in the UI
- Test with VIDEO format ads from YouTube advertisers
- Confirm the transformation success rate reaches 100% (10/10 creatives)
