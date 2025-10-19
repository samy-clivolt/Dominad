# Bug: YouTube Video Downloads Failing on Vercel Deployment

## Bug Description

YouTube video downloads are consistently failing on the Vercel production deployment, even though previous attempts were made to fix this issue. The application uses `youtube-dl-exec` which is supposed to bundle the yt-dlp binary, but it's not working in the Vercel serverless environment.

**Symptoms:**
- Downloads work perfectly in local development
- All download attempts fail in Vercel production with ENOENT errors
- Error: `spawn /var/task/.next/server/bin/yt-dlp` - binary not found
- Multiple fallback strategies (youtube-dl-exec, ytdl-core, yt-dlp) all fail
- ytdl-core fails with "Sign in to confirm you're not a bot" error
- youtube-dl-exec fails with ENOENT (binary not found at path `/var/task/.next/server/bin/yt-dlp`)

**Expected Behavior:**
YouTube videos should download successfully in production using the bundled yt-dlp binary from `youtube-dl-exec`

**Actual Behavior:**
All download attempts fail with binary not found errors or bot detection blocks

## Problem Statement

The `youtube-dl-exec` package is trying to spawn a yt-dlp binary at `/var/task/.next/server/bin/yt-dlp`, but this binary is not being included in the Vercel deployment bundle. Next.js is not copying the yt-dlp binary from `node_modules/youtube-dl-exec/bin/` to the build output.

## Solution Statement

Configure Next.js to properly bundle the yt-dlp binary from `youtube-dl-exec` into the serverless deployment. This requires:

1. Adding webpack configuration to copy the yt-dlp binary to the output directory
2. Configuring the binary path to point to the correct location in the Vercel lambda environment
3. Ensuring proper file permissions and execution rights for the binary
4. Adding proper serverOutputStandalone configuration for Vercel
5. Potentially using a different approach: switching to a pure JavaScript solution or using a Vercel-compatible download service

## Steps to Reproduce

1. Deploy the application to Vercel
2. Navigate to the competitors page
3. Try to scrape Google Ads for a competitor with YouTube video ads
4. Click "Analyze" on any YouTube video ad
5. Observe the error in logs: "YouTube download failed: Failed to download video"
6. Check Vercel logs to see ENOENT error: `spawn /var/task/.next/server/bin/yt-dlp`

## Root Cause Analysis

**Primary Issue:** Next.js webpack bundling does not include the yt-dlp binary from `youtube-dl-exec`

The logs show three distinct failure modes:

1. **youtube-dl-exec failure (ENOENT):** The package attempts to execute `/var/task/.next/server/bin/yt-dlp` but this binary doesn't exist because:
   - Next.js doesn't automatically copy binaries from node_modules to the build output
   - The `youtube-dl-exec` package expects the binary at a specific path
   - Vercel's lambda environment at `/var/task/` doesn't have access to the original `node_modules/youtube-dl-exec/bin/` directory

2. **ytdl-core failure (Bot Detection):** Error message "Sign in to confirm you're not a bot"
   - YouTube is blocking @distube/ytdl-core with bot detection
   - This is a known issue with ytdl-core - YouTube frequently updates their protections
   - Not a reliable fallback strategy

3. **System yt-dlp failure:** Not attempted because `isYtDlpInstalled()` returns false in serverless
   - Correctly detects that system yt-dlp is not available in Vercel
   - This is expected behavior

**Why the bundled binary approach doesn't work:**
- `youtube-dl-exec` stores its binary in `node_modules/youtube-dl-exec/bin/yt-dlp`
- Next.js webpack only bundles JavaScript files by default
- Binary executables need explicit configuration to be included
- Vercel's serverless functions run from `/var/task/` with a different directory structure

**Alternative approaches to consider:**
1. Use webpack configuration to copy the binary (complex, fragile)
2. Switch to a pure JavaScript implementation (limited, may not work)
3. Use external video download service API (adds dependency, costs money)
4. Use Vercel Edge Functions with different runtime (requires architecture changes)
5. Pre-download videos and serve from CDN (not feasible for dynamic content)

## Relevant Files

Use these files to fix the bug:

- **src/lib/dashboard/youtube-downloader.ts** (130 lines)
  - Contains the download logic with multiple fallback strategies
  - `downloadWithYoutubeDlExec()` function tries to use youtube-dl-exec
  - Currently tries to spawn binary at incorrect path in serverless
  - Needs configuration to use correct binary path or alternative approach

- **next.config.ts** (26 lines)
  - Next.js configuration file
  - Needs webpack configuration to bundle the yt-dlp binary
  - Needs serverComponentsExternalPackages configuration
  - Needs outputFileTracingIncludes for Vercel deployment

- **package.json** (102 lines)
  - Contains `youtube-dl-exec` dependency (version ^3.0.26)
  - May need additional dependencies for alternative solutions
  - Verify pnpm vs npm compatibility with binary bundling

### New Files

- **scripts/copy-yt-dlp-binary.js**
  - Custom script to copy yt-dlp binary during build
  - Ensures binary is available in the correct location for Vercel
  - Handles platform-specific binary selection (linux for Vercel)

- **vercel.json** (optional)
  - Vercel-specific configuration
  - Can specify file includes and function configuration
  - May help with binary bundling

## Step by Step Tasks

### 1. Investigate youtube-dl-exec binary location and configuration

- Read the youtube-dl-exec package source to understand binary resolution
- Check where the binary is stored in node_modules
- Determine the correct path configuration for Vercel lambda environment
- Document the expected binary path vs actual path in serverless

### 2. Configure Next.js to bundle the yt-dlp binary

- Update `next.config.ts` with webpack configuration to copy binary files
- Add `outputFileTracingIncludes` configuration for Vercel
- Configure `serverComponentsExternalPackages` for youtube-dl-exec
- Test that binary is included in `.next/standalone/` output

### 3. Create build script to ensure binary availability

- Create `scripts/copy-yt-dlp-binary.js` to copy binary during build
- Ensure Linux binary is selected (Vercel uses Amazon Linux 2)
- Set proper file permissions (chmod +x)
- Add script to `package.json` build process

### 4. Update youtube-downloader.ts to use correct binary path

- Detect serverless environment properly
- Configure youtube-dl-exec to use the bundled binary path
- Add environment variable for custom binary path if needed
- Improve error handling and logging for binary path issues

### 5. Add fallback strategy using alternative download method

- Research and implement alternative pure-JS download approach
- Consider using direct stream download with proper headers
- Add YouTube API as alternative (requires YOUTUBE_API_KEY)
- Ensure graceful degradation if binary approach fails

### 6. Test locally with production build

- Run `pnpm build` to create production build
- Test if binary is included in `.next/standalone/`
- Verify binary has execute permissions
- Test video download with local production server

### 7. Deploy to Vercel preview and test

- Create a preview deployment to Vercel
- Test video download functionality on preview URL
- Check Vercel function logs for any errors
- Verify binary is accessible at expected path

### 8. Run validation commands

- Execute all validation commands to ensure fix works
- Test multiple video URLs
- Verify all three download strategies work or fail gracefully
- Confirm no regressions in local development

## Validation Commands

Execute every command to validate the bug is fixed with zero regressions.

**Local Development Testing:**
```bash
# Build the application
pnpm build

# Check if yt-dlp binary exists in build output
ls -la .next/standalone/node_modules/youtube-dl-exec/bin/

# Check if binary is in server output
find .next -name "yt-dlp*" -type f

# Start production server locally
pnpm start

# Test video download (manual test in browser)
# Navigate to http://localhost:3000/dashboard/competitors
# Try to analyze a YouTube video ad
```

**Vercel Preview Testing:**
```bash
# Create a preview branch
git checkout -b fix/vercel-youtube-download

# Commit changes
git add .
git commit -m "fix: Configure Next.js to bundle yt-dlp binary for Vercel"

# Push to trigger Vercel preview
git push origin fix/vercel-youtube-download

# After deployment completes:
# 1. Open Vercel preview URL
# 2. Navigate to /dashboard/competitors
# 3. Scrape competitor ads
# 4. Click "Analyze" on YouTube video ad
# 5. Verify download succeeds
# 6. Check Vercel function logs for success
```

**Check Vercel Logs:**
```bash
# Install Vercel CLI if not already installed
npm i -g vercel

# Pull project
vercel link

# Check function logs after testing
vercel logs

# Look for successful download messages:
# - "Video downloaded successfully with youtube-dl-exec"
# - "Video analysis completed and stored"
```

**Regression Testing:**
```bash
# Ensure local development still works
pnpm dev

# Test video analysis locally
# Navigate to http://localhost:3000/dashboard/competitors

# Verify TypeScript compilation
pnpm tsc --noEmit

# Verify linting
pnpm lint
```

## Notes

**Important Considerations:**

1. **Binary Size:** The yt-dlp binary adds ~30MB to deployment size. Vercel has a 50MB limit for serverless functions. Monitor bundle size carefully.

2. **Alternative Solution:** If binary bundling proves too complex, consider:
   - Using a dedicated video download API service (e.g., RapidAPI YouTube downloader)
   - Implementing server-side video proxy with proper headers
   - Using YouTube Data API v3 for metadata only (no video download)

3. **Platform-Specific Binary:** Vercel runs on Amazon Linux 2. Ensure the correct Linux binary is bundled, not macOS or Windows versions.

4. **Execution Permissions:** The binary must have execute permissions (`chmod +x`). This may require post-build script.

5. **Environment Variables:** May need to add `YOUTUBE_DL_BINARY_PATH` environment variable in Vercel project settings to override default path.

6. **pnpm vs npm:** The project uses pnpm. Verify that `youtube-dl-exec` binary bundling works correctly with pnpm's symlink-based node_modules structure.

7. **Next.js Standalone Output:** Vercel may use standalone output mode. Ensure binary is included in `.next/standalone/` directory.

8. **Recent Changes:** The README mentions recent commits switching from npm to pnpm and back for Vercel deployment. This suggests potential package manager compatibility issues.

9. **ytdl-core Bot Detection:** @distube/ytdl-core is failing due to YouTube bot detection. This is a cat-and-mouse game - the library may need frequent updates to stay ahead of YouTube's protections.

10. **Serverless Constraints:** Remember that Vercel serverless functions have:
    - 50MB deployment size limit
    - 512MB /tmp storage
    - 10-second execution timeout (hobby plan) or 60 seconds (pro plan)
    - Cold start latency

**Success Criteria:**
- YouTube video downloads work on Vercel production
- No ENOENT errors in logs
- Binary is properly bundled and executable
- Fallback strategies work if primary method fails
- Local development remains unaffected
- Build completes successfully with binary included
