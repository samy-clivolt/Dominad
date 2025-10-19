# Bug: YouTube Video Download Failing on Vercel Production

## Bug Description
The video download feature is completely broken on Vercel production deployment. When users attempt to analyze a YouTube video ad via the `/api/analyze-video-ad` endpoint, they receive the error: **"Failed to download YouTube video from the provided URL."**

**Symptoms:**
- Video analysis fails immediately with download error
- Error occurs only on Vercel production, not in local development
- The `video-analysis-advanced` Mastra tool cannot download YouTube videos to analyze them
- Users cannot use the video ad analysis feature at all

**Expected Behavior:**
YouTube videos should download successfully to a temporary location, be analyzed by Google Gemini AI, then cleaned up automatically - working seamlessly on Vercel's serverless environment.

**Actual Behavior:**
Downloads fail completely, preventing the entire video analysis pipeline from working.

## Problem Statement
The YouTube video download system is incompatible with Vercel's serverless environment due to:
1. File system write restrictions (Vercel is read-only except `/tmp`)
2. Potential binary execution permission issues with `youtube-dl-exec`
3. Incorrect output path configuration (trying to write to `public/videos/` instead of `/tmp`)
4. Player script cache files appearing in root directory indicating `ytdl-core` filesystem issues

## Solution Statement
Refactor the YouTube download system to be fully compatible with Vercel's serverless constraints by:
1. Ensuring ALL downloads go to `/tmp` directory on Vercel
2. Adding proper environment detection for serverless vs local environments
3. Implementing better error handling and fallback strategies
4. Testing the bundled `youtube-dl-exec` binary permissions on Vercel
5. Cleaning up player script cache pollution in the root directory
6. Adding `.gitignore` rules to prevent committing temporary download artifacts

## Steps to Reproduce
1. Deploy the application to Vercel production
2. Navigate to the competitors page and try to analyze a YouTube video ad
3. Call POST `/api/analyze-video-ad` with a valid YouTube URL
4. Observe the error: "Failed to download YouTube video from the provided URL"
5. Check Vercel logs to see the download failure details

## Root Cause Analysis

### Primary Issues:

**1. Filesystem Path Incompatibility**
- `src/lib/dashboard/video-downloader.ts:55` hardcodes output to `public/videos/` directory
- Vercel's filesystem is read-only in production except for `/tmp` (512MB limit)
- The code doesn't detect serverless environment and adjust paths accordingly

**2. youtube-dl-exec Binary Permissions**
- `youtube-dl-exec` bundles a yt-dlp binary (~30MB) in the npm package
- On Vercel, binaries may not have execute permissions by default
- The package may need special configuration to work in serverless

**3. ytdl-core Player Script Pollution**
- `@distube/ytdl-core` is creating player script cache files in root directory
- Files like `1760711983481-player-script.js` (2.6MB each) should not be committed
- These files indicate ytdl-core is trying to cache YouTube player data locally
- Suggests ytdl-core fallback isn't properly configured for serverless

**4. Missing Environment Detection**
- `src/lib/dashboard/youtube-downloader.ts:301` checks for `process.env.VERCEL`
- But the download path is set in `video-downloader.ts` before this check happens
- Need to propagate serverless detection to output path logic

**5. Error Handling Masking Root Cause**
- Generic "Failed to download YouTube video" message doesn't reveal actual error
- Need more detailed error logging to diagnose Vercel-specific issues
- Should log the actual filesystem error, permissions error, or binary execution error

### Secondary Issues:

**6. No Verification of /tmp Directory**
- Code assumes `/tmp` exists and is writable on Vercel
- Should verify and create directory with proper error handling

**7. Missing Cleanup on Failure**
- If download partially succeeds but analysis fails, temp files may not be cleaned up
- Could hit Vercel's 512MB `/tmp` limit over time

## Relevant Files

### Core Files to Fix:

**`src/lib/dashboard/video-downloader.ts`** (PRIMARY FIX LOCATION)
- **Line 55:** Hardcoded `path.join(process.cwd(), 'public', 'videos')` - must change to `/tmp` on Vercel
- **Line 68-72:** Calls `downloadYouTubeVideo` but doesn't configure serverless mode
- **Line 58:** Returns public path `/videos/${outputFileName}` which is wrong for serverless
- **Why relevant:** This is the entry point that determines where videos are downloaded
- **Fix needed:** Environment-aware path selection (local: `public/videos/`, Vercel: `/tmp/videos/`)

**`src/lib/dashboard/youtube-downloader.ts`** (SECONDARY FIX LOCATION)
- **Line 68-110:** `downloadWithYoutubeDlExec` function may fail on Vercel due to binary permissions
- **Line 116-212:** `downloadWithYtdlCore` function creating player script pollution
- **Line 285-296:** Directory creation logic should handle `/tmp` on Vercel
- **Line 301-308:** Serverless detection is correct but comes too late
- **Why relevant:** Contains the actual download logic for all strategies
- **Fix needed:** Better error logging, binary permission handling, cache directory configuration

**`src/mastra/tools/video-analysis-advanced.ts`** (INTEGRATION FIX)
- **Line 283-321:** YouTube download integration point
- **Line 289-294:** Sets temp path using `os.tmpdir()` which is correct
- **Line 298-311:** Error handling needs more detail for debugging
- **Why relevant:** This is where downloads are triggered from the API
- **Fix needed:** Better error propagation and logging

**`src/app/api/analyze-video-ad/route.ts`** (ERROR HANDLING FIX)
- **Line 45-66:** Calls video analysis tool and handles errors
- **Line 58-65:** Generic error messages don't help diagnose Vercel issues
- **Why relevant:** User-facing API that needs better error messages
- **Fix needed:** More detailed error responses for debugging

### New Files:

**`src/lib/dashboard/video-storage.ts`** (NEW UTILITY)
- Create new utility to abstract storage location logic
- Should provide `getVideoStoragePath()` that returns correct path based on environment
- Should provide `cleanupVideo()` for proper cleanup on both local and serverless
- Should handle Vercel-specific `/tmp` constraints

### Configuration Files:

**`.gitignore`**
- **Line 62-64:** Already ignores video files in `public/videos/`
- **Why relevant:** Need to add rules to ignore player script cache pollution
- **Fix needed:** Add `*-player-script.js` to prevent committing ytdl-core cache

**`vercel.json`**
- **Current:** Basic build configuration
- **Why relevant:** May need to configure for binary execution permissions
- **Fix needed:** Potentially add `functions` configuration or increase function memory

**`package.json`**
- **Line 31:** `@distube/ytdl-core: ^4.16.12` - may need configuration
- **Line 83:** `youtube-dl-exec: ^3.0.26` - may need binary path configuration
- **Why relevant:** Dependencies may need post-install scripts for Vercel
- **Fix needed:** Investigate if youtube-dl-exec needs special Vercel configuration

## Step by Step Tasks

### Step 1: Create Video Storage Utility
Create a new utility file to abstract storage location logic for local vs serverless environments.

- Create `src/lib/dashboard/video-storage.ts` with environment-aware path logic
- Implement `getVideoStoragePath(filename: string): string` function
  - Returns `public/videos/${filename}` for local development (NODE_ENV !== 'production')
  - Returns `/tmp/videos/${filename}` for Vercel (process.env.VERCEL === '1' or NODE_ENV === 'production')
- Implement `getVideoPublicUrl(filename: string): string` function
  - Returns `/videos/${filename}` for local (served from public directory)
  - Returns temporary signed URL or base64 data for serverless (videos not publicly accessible)
- Implement `ensureVideoDirectory(): Promise<void>` function
  - Creates storage directory with proper permissions
  - Handles both `/tmp` and `public/videos/` directories
- Implement `cleanupVideo(filePath: string): Promise<void>` function
  - Safely deletes video file with error handling
  - Logs cleanup failures but doesn't throw
- Add comprehensive logging for debugging path issues on Vercel

### Step 2: Update youtube-downloader.ts for Better Error Handling
Improve error messages and logging to help diagnose Vercel-specific failures.

- **Line 74-110:** Wrap `downloadWithYoutubeDlExec` in try-catch with detailed error logging
  - Log the actual error from youtube-dl-exec (permissions, binary not found, etc.)
  - Log the full output path being used
  - Log whether running in serverless environment
- **Line 116-212:** Configure ytdl-core to use `/tmp` for player script cache
  - Add agent options to prevent file caching: `agent: { localAddress: null }`
  - Or configure cache directory to `/tmp/.ytdl-core-cache` on Vercel
- **Line 285-296:** Enhance directory creation error handling
  - Log the exact directory path being created
  - Log permission errors separately from other errors
  - On Vercel, verify `/tmp` is writable before proceeding
- **Line 301-308:** Add detailed logging for strategy selection
  - Log all available strategies and why each is chosen/skipped
  - Log environment variables: VERCEL, AWS_LAMBDA_FUNCTION_NAME, NODE_ENV
- Add `DEBUG_VIDEO_DOWNLOAD` environment variable support for verbose logging

### Step 3: Refactor video-downloader.ts to Use Video Storage Utility
Replace hardcoded paths with calls to the new storage utility.

- **Line 55:** Replace `path.join(process.cwd(), 'public', 'videos')` with `await getVideoStoragePath(outputFileName)`
- **Line 56:** Remove `outputFileName` as it's now handled by utility
- **Line 57:** Remove `outputPath` construction as it's now in utility
- **Line 58:** Replace `publicPath` with `await getVideoPublicUrl(outputFileName)`
- **Line 60-65:** Update logging to show both storage path and public URL
- **Line 68-72:** Pass correct `outputPath` from utility to `downloadYouTubeVideo`
- **Line 81-84:** Return the public URL from utility, not hardcoded path
- **Line 97:** Use `cleanupVideo()` utility on failure (if file was partially created)
- Import and use `ensureVideoDirectory()` before attempting download

### Step 4: Update video-analysis-advanced.ts Integration
Ensure the video analysis tool uses correct paths and handles Vercel constraints.

- **Line 289-294:** Update to use `getVideoStoragePath()` utility instead of hardcoded temp path
  - This ensures consistency with other video download code
  - Allows centralized control of storage location
- **Line 298-311:** Improve error handling and propagation
  - Catch specific error types (permissions, disk space, binary not found)
  - Return detailed error messages that help diagnose Vercel issues
  - Include the storage path in error messages for debugging
- **Line 313-314:** Add logging of download strategy used (youtube-dl-exec vs ytdl-core)
- **Line 315-321:** Update error messages to be more specific
  - "Failed to download YouTube video: ${specific error reason}"
  - Include whether running on Vercel in error context
- **Line 433-441:** Ensure cleanup happens in all error scenarios
  - Use `cleanupVideo()` utility for consistent cleanup
  - Log cleanup success/failure

### Step 5: Improve API Error Handling
Make error messages from the API more helpful for debugging production issues.

- **Line 58-65:** Enhance error response in `src/app/api/analyze-video-ad/route.ts`
  - Include more context: "Failed to download YouTube video on Vercel: ${error}"
  - Add `platform` field to error response (vercel, local, aws, etc.)
  - Add `storageBackend` field (tmp, public, etc.)
- Add request ID or correlation ID for tracing errors across logs
- Log environment information on first API call (Vercel region, Node version, available storage)
- Return HTTP 503 for temporary failures (disk full) vs 500 for permanent failures (binary missing)

### Step 6: Fix Player Script Cache Pollution
Clean up existing pollution and prevent future occurrences.

- Delete existing player script files in root directory:
  - Remove `/1760711983481-player-script.js`
  - Remove `/1760711983490-player-script.js`
- Update `.gitignore` to ignore player script cache files:
  - Add `*-player-script.js` pattern
  - Add `.ytdl-core-cache/` directory pattern
- Configure ytdl-core in `youtube-downloader.ts` to use `/tmp` for cache:
  - Set cache location to `/tmp/.ytdl-core-cache` on serverless
  - Set cache location to `.ytdl-core-cache/` locally (already gitignored)

### Step 7: Test Fix Locally
Run comprehensive tests to ensure changes work in local development.

- Run existing test script: `pnpm tsx scripts/test-youtube-download.ts`
  - Verify downloads work with new storage utility
  - Verify cleanup happens correctly
  - Verify error messages are detailed
- Test the full video analysis flow:
  - Start dev server: `pnpm dev`
  - Call POST `/api/analyze-video-ad` with test YouTube URL
  - Verify video downloads to correct local path (`public/videos/`)
  - Verify analysis completes successfully
  - Verify video is cleaned up after analysis
- Check for any player script cache pollution:
  - Verify no new `*-player-script.js` files appear in root
  - Verify `.ytdl-core-cache/` is created if ytdl-core runs
- Test error scenarios:
  - Invalid YouTube URL - verify clear error message
  - Network timeout - verify retry logic works
  - Disk full simulation - verify graceful error handling

### Step 8: Add Vercel-Specific Configuration (if needed)
Configure Vercel project for binary execution if youtube-dl-exec needs it.

- Check if `youtube-dl-exec` binary has execute permissions on Vercel
- If needed, update `vercel.json` to configure functions:
  ```json
  {
    "functions": {
      "src/app/api/analyze-video-ad/route.ts": {
        "memory": 1024,
        "maxDuration": 60
      }
    }
  }
  ```
- Consider increasing memory if video downloads need more RAM
- Consider increasing maxDuration if large videos take longer to download

### Step 9: Deploy to Vercel Preview and Test
Create a preview deployment to test the fix before merging to main.

- Create preview branch: `git checkout -b fix/vercel-video-download`
- Commit all changes: `git add . && git commit -m "fix: Make YouTube downloads work on Vercel serverless"`
- Push to trigger preview deployment: `git push origin fix/vercel-video-download`
- Get preview URL from Vercel dashboard
- Test video analysis on preview deployment:
  - Navigate to competitors page
  - Analyze a YouTube video ad
  - Verify download succeeds
  - Check Vercel logs for any errors
  - Verify cleanup happens (check Vercel `/tmp` usage)
- Test error scenarios on preview:
  - Invalid URL
  - Very large video (>100MB)
  - Private/deleted video
- Monitor Vercel logs for detailed error messages

### Step 10: Run Validation Commands
Execute validation commands to ensure zero regressions and the bug is fixed.

- Run all validation commands listed in "Validation Commands" section below
- Verify all tests pass
- Verify no TypeScript errors
- Verify Vercel preview deployment works
- Document any findings or edge cases discovered

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

**Local Development Tests:**
- `pnpm tsc --noEmit` - Verify no TypeScript errors introduced
- `pnpm lint` - Verify code quality standards met
- `pnpm tsx scripts/test-youtube-download.ts` - Run YouTube download test suite
- `pnpm build` - Verify production build succeeds
- `ls -la | grep player-script` - Verify no player script cache pollution in root
- `git status` - Verify no untracked player script files

**Manual Testing (Local):**
- Start dev server: `pnpm dev`
- Test endpoint: `curl -X POST http://localhost:3000/api/analyze-video-ad -H "Content-Type: application/json" -d '{"adId":"test-123","videoUrl":"https://www.youtube.com/watch?v=jNQXAC9IVRw","competitorId":"test-comp"}'`
- Verify response contains `"success":true`
- Check `public/videos/` for downloaded file
- Verify file is cleaned up after analysis

**Vercel Preview Testing:**
- Deploy preview: `git push origin fix/vercel-video-download`
- Get preview URL from Vercel dashboard
- Test endpoint: `curl -X POST https://your-preview-url.vercel.app/api/analyze-video-ad -H "Content-Type: application/json" -d '{"adId":"test-123","videoUrl":"https://www.youtube.com/watch?v=jNQXAC9IVRw","competitorId":"test-comp"}'`
- Verify response contains `"success":true`
- Check Vercel function logs for detailed success messages
- Verify no errors in logs

**Production Verification (After Merge):**
- Merge to main only after preview tests pass
- Test production endpoint with same curl command
- Monitor Vercel production logs for first few video analyses
- Verify no user-reported errors

## Notes

### Serverless Environment Constraints on Vercel:
- **Read-only filesystem:** Only `/tmp` is writable (512MB limit)
- **Ephemeral storage:** Files in `/tmp` don't persist between function invocations
- **Binary execution:** May need special configuration for bundled binaries
- **Function timeout:** Default 10s, max 60s for Pro plans, 300s for Enterprise
- **Memory limits:** Default 1024MB, configurable up to 3008MB

### youtube-dl-exec vs ytdl-core Comparison:
- **youtube-dl-exec:**
  - Pros: Most reliable, bundles yt-dlp binary, works on most videos
  - Cons: Large package size (~30MB), may have permission issues on serverless
  - Best for: Production use when permissions are handled correctly
- **ytdl-core:**
  - Pros: Pure JavaScript, no binary needed, smaller package size
  - Cons: Often blocked by YouTube, creates cache pollution, less reliable
  - Best for: Fallback option when youtube-dl-exec fails

### Cleanup Strategy:
1. **Always** download to `/tmp` on Vercel (ephemeral, auto-cleaned between invocations)
2. **Always** clean up after successful analysis (don't rely on auto-cleanup)
3. **Always** clean up on error (to prevent `/tmp` filling up on retries)
4. **Monitor** `/tmp` usage to ensure cleanup is working

### Alternative Solutions Considered:
1. **Use external video API:** Too expensive, adds latency
2. **Stream video without downloading:** Google Gemini API requires uploaded files
3. **Use Vercel Blob Storage:** Adds complexity and cost, unnecessary for temporary files
4. **Pre-download videos:** Not feasible, we don't know URLs in advance

### Debug Environment Variables:
Add these to Vercel project settings for verbose debugging if needed:
- `DEBUG_VIDEO_DOWNLOAD=true` - Enable verbose download logging
- `LOG_LEVEL=debug` - Enable debug-level logs across application
- `FORCE_YTDL_CORE=true` - Force using ytdl-core instead of youtube-dl-exec (for testing)

### Success Criteria:
- ✅ YouTube videos download successfully on Vercel production
- ✅ Video analysis completes end-to-end without errors
- ✅ Temporary files are cleaned up properly
- ✅ No player script cache pollution in repository
- ✅ Error messages are clear and actionable
- ✅ Local development still works as before
- ✅ No increase in deployment size or build time
- ✅ No regressions in existing features
