# Chore: Fix Vercel Production Video Download with yt-dlp Dependency

## Chore Description
The production deployment on Vercel is failing video download operations because `yt-dlp` (a system binary) is not installed in the serverless environment. This causes the video analysis feature to fail with the error: "Failed to download YouTube video. Make sure yt-dlp is installed."

The root issue is that both `src/lib/dashboard/video-downloader.ts` and `src/mastra/tools/video-analysis-advanced.ts` rely on `yt-dlp` as a system binary, which is not available in Vercel's serverless runtime. Vercel's serverless functions run in a restricted Node.js environment without access to external binaries like `yt-dlp`.

**Solutions to Implement:**

1. **Replace yt-dlp with a JavaScript-based solution** - Use `@distube/ytdl-core` or `ytdl-core` npm packages which are pure JavaScript implementations that work in serverless environments
2. **Add fallback to direct YouTube API** - Use YouTube Data API v3 to fetch video metadata without downloading
3. **Add environment detection** - Detect Vercel/serverless environment and use alternative methods
4. **Update error handling** - Provide clear error messages when video download is not possible

This fix will ensure video analysis works in both local development (with optional yt-dlp) and production (with JavaScript alternatives).

## Relevant Files
Use these files to resolve the chore:

- **`src/lib/dashboard/video-downloader.ts`** - Currently uses `yt-dlp` via child_process exec. Needs to be refactored to use JavaScript-based YouTube download library (`@distube/ytdl-core`) with fallback logic for serverless environments.

- **`src/mastra/tools/video-analysis-advanced.ts`** - Currently uses `yt-dlp` to download YouTube videos for Gemini analysis (lines 280-314). Needs same refactor as video-downloader.ts to use JavaScript-based solution.

- **`src/app/api/analyze-video-ad/route.ts`** - Uses `videoAnalysisAdvanced` Mastra tool which depends on video download functionality. No direct changes needed but should be tested after fixing the underlying tools.

- **`package.json`** - Needs to add `@distube/ytdl-core` dependency (or alternative like `ytdl-core`) as a replacement for the system-level yt-dlp binary.

- **`.env.example`** - Already has `GOOGLE_API_KEY` documented for Gemini. Should add note about YouTube downloads in serverless environments.

- **`README.md`** - Currently documents yt-dlp as optional dependency (lines 24-29). Needs update to reflect new JavaScript-based approach and note that serverless environments use different method.

### New Files
- **`src/lib/dashboard/youtube-downloader.ts`** - New abstraction layer that handles YouTube video downloads with multiple strategies: JavaScript library (production/serverless), yt-dlp (local development), and direct URL (fallback).

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Add JavaScript YouTube Downloader Dependency
- Install `@distube/ytdl-core` package which is a maintained fork of ytdl-core with better reliability
- Run: `pnpm add @distube/ytdl-core`
- This package works in serverless environments without system dependencies

### Step 2: Create YouTube Downloader Abstraction Layer
- Create new file `src/lib/dashboard/youtube-downloader.ts` with a unified interface for downloading YouTube videos
- Implement strategy pattern with three download methods:
  1. **JavaScript Library Strategy** (primary for production): Use `@distube/ytdl-core` to download videos in Node.js environment
  2. **yt-dlp Strategy** (fallback for local): Check if yt-dlp is installed and use it if available
  3. **Direct Stream Strategy** (last resort): Return YouTube video URL directly for streaming
- Add environment detection to automatically select best strategy (prefer JS library in serverless/Vercel, prefer yt-dlp locally if installed)
- Export interface: `downloadYouTubeVideo(url: string, options?: { preferLocal?: boolean }): Promise<{ success: boolean; filePath?: string; stream?: ReadableStream; error?: string }>`
- Add proper error handling and logging for each strategy
- Include video format selection logic (prefer mp4, highest quality under 50MB for serverless)

### Step 3: Refactor video-downloader.ts to Use New Abstraction
- Update `src/lib/dashboard/video-downloader.ts` to use the new `youtube-downloader.ts` module
- Replace direct `yt-dlp` exec calls with calls to the new abstraction layer
- Keep the same public interface (`downloadVideoFromYouTube`) to avoid breaking existing code
- Update `isYtDlpInstalled()` function to check for both yt-dlp and JavaScript library availability
- Add fallback logic: if video download fails, return thumbnail URL instead of failing completely
- Improve error messages to distinguish between local development issues and production issues

### Step 4: Refactor video-analysis-advanced.ts Mastra Tool
- Update `src/mastra/tools/video-analysis-advanced.ts` (lines 280-314) to use new YouTube downloader abstraction
- Replace yt-dlp exec logic with import from `youtube-downloader.ts`
- Handle both file-based downloads (local) and stream-based downloads (serverless)
- For Gemini file uploads, support both local file paths and Buffer/Stream uploads
- Add better error handling with specific messages for:
  - YouTube download failures (suggest checking API keys or network)
  - Gemini upload failures (file size, format issues)
  - Video processing timeouts
- Ensure temp file cleanup works correctly for both strategies

### Step 5: Update Environment Configuration
- Update `.env.example` to document the new YouTube download approach
- Add comment explaining that serverless environments use JavaScript-based downloads automatically
- Note that yt-dlp is still optional for local development but not required
- Add section explaining video size limitations in serverless (recommend under 50MB)

### Step 6: Update Documentation
- Update `README.md` section "Prerequisites" (lines 24-29) to reflect new approach:
  - Note that yt-dlp is now optional even for local development
  - Explain that production uses JavaScript-based downloading automatically
  - Keep yt-dlp installation instructions but mark as "optional for local development"
- Add new "Deployment" section explaining Vercel-specific considerations:
  - Video downloads use JavaScript library in serverless
  - File size limitations (50MB recommended limit)
  - Temp file handling in /tmp directory

### Step 7: Add Vercel Deployment Configuration Check
- Review `vercel.json` to ensure proper Node.js runtime configuration
- Verify that `/tmp` directory usage is properly configured (Vercel allows up to 512MB in /tmp)
- Add environment variable for `NODE_ENV=production` if not already set
- Consider adding `YOUTUBE_DOWNLOAD_STRATEGY` env var for manual override if needed

### Step 8: Test YouTube Download Functionality
- Test locally with yt-dlp installed to ensure backward compatibility
- Test locally without yt-dlp to verify JavaScript library works
- Create test script `scripts/test-youtube-download.ts` that:
  - Downloads a sample YouTube video URL
  - Verifies file is created and readable
  - Tests both strategies (JS library and yt-dlp if available)
  - Cleans up temp files
- Run test with: `pnpm tsx scripts/test-youtube-download.ts`

### Step 9: Test Video Analysis Tool Integration
- Test `videoAnalysisAdvanced` Mastra tool with YouTube URLs
- Verify Gemini API receives video correctly via both download methods
- Test with various YouTube video formats and lengths
- Verify temp file cleanup happens correctly
- Test error scenarios (invalid URLs, network failures, Gemini API errors)

### Step 10: Run Validation Commands
- Build the application to catch any TypeScript errors
- Run type checking to ensure no type issues
- Start dev server and test video analysis feature end-to-end
- Deploy to Vercel preview environment and test production behavior

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm install` - Install new dependencies (@distube/ytdl-core)
- `pnpm tsc --noEmit` - Type check all TypeScript files for errors
- `pnpm build` - Build the Next.js application for production
- `pnpm tsx scripts/test-youtube-download.ts` - Test YouTube download functionality (create this test script)
- `pnpm dev` - Start development server and manually test video analysis at `/dashboard/competitors/[id]`
- Deploy to Vercel preview and test video analysis feature in production environment

## Notes

### Why JavaScript Library Over yt-dlp?
- **Serverless Compatibility**: JavaScript packages work in Vercel's Node.js runtime without system binaries
- **No External Dependencies**: Eliminates need for Docker containers or custom build steps
- **Better Error Handling**: JavaScript errors are easier to catch and handle than exec errors
- **Faster Cold Starts**: No need to spawn child processes

### @distube/ytdl-core vs ytdl-core
- `@distube/ytdl-core` is a maintained fork of the original `ytdl-core`
- Better handling of YouTube's changing signatures and algorithms
- More active maintenance and bug fixes
- Drop-in replacement with same API

### Alternative Solutions Considered but Rejected
1. **Docker container with yt-dlp**: Adds complexity, slower cold starts, Vercel doesn't easily support custom Docker
2. **AWS Lambda Layer with yt-dlp**: Requires moving off Vercel or hybrid architecture
3. **External video download service**: Adds latency, cost, and another failure point
4. **YouTube iframe embed only**: Doesn't provide video file for Gemini analysis

### Serverless File Size Limits
- Vercel serverless functions have 50MB response limit
- `/tmp` directory has 512MB storage limit
- For videos >50MB, consider:
  - Downloading lower quality format
  - Streaming directly to Gemini if API supports it
  - Showing error message to user asking for shorter video

### Testing on Vercel
To test in production without breaking main deployment:
1. Create preview branch: `git checkout -b fix/vercel-video-download`
2. Push and deploy to Vercel preview: `git push origin fix/vercel-video-download`
3. Test video analysis on preview URL
4. Merge to main only after confirming it works

### Backward Compatibility
- Keep existing `isYtDlpInstalled()` function for local development detection
- Maintain same function signatures for `downloadVideoFromYouTube()`
- Add deprecation notice if yt-dlp usage is detected (suggest using JS library)
