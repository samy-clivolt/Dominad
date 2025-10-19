# Bug: Vercel Build Fails - Cannot Find copy-yt-dlp-binary.js Script

## Bug Description

The Vercel deployment is failing during the build process with the error:
```
Error: Cannot find module '/vercel/path0/scripts/copy-yt-dlp-binary.js'
```

This occurs because the build script tries to run `node scripts/copy-yt-dlp-binary.js` after the Next.js build, but Vercel's file system structure during build is different from local development. Additionally, the entire approach of bundling binary executables (`yt-dlp`) is problematic for serverless environments.

**Symptoms:**
- Build fails on Vercel with MODULE_NOT_FOUND error
- Script path `/vercel/path0/scripts/copy-yt-dlp-binary.js` does not exist
- Previous YouTube download attempts failed even with binary bundling attempts
- `youtube-dl-exec` requires native binaries that don't work reliably in serverless

**Expected Behavior:**
- Build should succeed on Vercel
- YouTube video downloads should work in production
- No dependency on native binaries or file system scripts

**Actual Behavior:**
- Build fails before deployment
- Cannot proceed to test video download functionality
- Binary-based approach is fundamentally incompatible with Vercel serverless

## Problem Statement

The current implementation tries to use `youtube-dl-exec` (which requires bundling the yt-dlp binary) and includes a post-build script to copy the binary. This approach has multiple failures:

1. **Build Script Path Issue:** The script path is incorrect in Vercel's build environment
2. **Binary Bundling Complexity:** Bundling native binaries for serverless is unreliable
3. **Wrong Architectural Approach:** Using binary executables in serverless functions is problematic

The referenced solution document (`ai_docs/yt/serverless-vercel-yt.md`) clearly recommends using **pure JavaScript libraries** like `ytdl-core` or `@ybd-project/ytdl-core` instead of binary-based solutions.

## Solution Statement

**Remove the binary-based approach entirely** and switch to a pure JavaScript solution:

1. **Remove build script dependency:** Eliminate `scripts/copy-yt-dlp-binary.js` from the build process
2. **Simplify Next.js config:** Remove webpack and file tracing configurations for binaries
3. **Switch to pure JS downloader:** Use `@ybd-project/ytdl-core` (improved fork) or `ytdl-core` as primary strategy
4. **Keep @distube/ytdl-core as fallback:** Already installed, can be secondary strategy
5. **Remove youtube-dl-exec:** This package is incompatible with serverless

This aligns with the recommended approach in the documentation and eliminates build failures.

## Steps to Reproduce

1. Commit current changes with build script in package.json
2. Push to GitHub to trigger Vercel deployment
3. Observe build failure with error:
   ```
   Error: Cannot find module '/vercel/path0/scripts/copy-yt-dlp-binary.js'
   ```
4. Build fails before deployment completes

## Root Cause Analysis

**Primary Cause:** Using `youtube-dl-exec` which requires bundling native binary executables

The error chain:
1. `package.json` includes `node scripts/copy-yt-dlp-binary.js` in build script
2. Vercel runs build in `/vercel/path0/` directory structure
3. Script path doesn't match expected location in Vercel's build environment
4. Build fails with MODULE_NOT_FOUND

**Deeper Issue:** Even if the script worked, the binary approach is flawed:
- Native binaries are platform-specific (Linux for Vercel)
- File permissions issues in serverless
- Binary size adds to deployment bundle (~30MB)
- Unreliable execution in ephemeral serverless containers
- Next.js file tracing doesn't guarantee binary inclusion

**Recommended Solution from Documentation:**
The document `ai_docs/yt/serverless-vercel-yt.md` explicitly states:
- ✅ Use `ytdl-core` or `@ybd-project/ytdl-core` (pure JavaScript)
- ✅ Stream videos directly without writing to disk
- ✅ Use Buffer/memory for temporary storage
- ❌ Do NOT use `youtube-dl` or `yt-dlp` (Python/binary)
- ❌ Avoid Docker or native dependencies

## Relevant Files

Use these files to fix the bug:

- **package.json** (line 10)
  - Contains broken build script: `"build": "next build && (node scripts/copy-yt-dlp-binary.js || true)"`
  - Needs to be simplified to just `"build": "next build"`
  - Should add `@ybd-project/ytdl-core` dependency
  - Can remove `youtube-dl-exec` dependency

- **src/lib/dashboard/youtube-downloader.ts** (444 lines)
  - Currently uses `youtube-dl-exec` as primary strategy (lines 70-139)
  - Currently uses `@distube/ytdl-core` as fallback (lines 145-248)
  - Needs to reverse priority: use pure JS solutions first
  - Should switch to `@ybd-project/ytdl-core` as primary
  - Remove `youtube-dl-exec` import and functions entirely

- **next.config.ts** (lines 24-50)
  - Contains complex webpack config for binary bundling
  - Contains `outputFileTracingIncludes` for binary files
  - Contains `serverExternalPackages` for youtube-dl-exec
  - All of this should be removed - not needed for pure JS solution

### Files to Delete

- **scripts/copy-yt-dlp-binary.js**
  - This script is no longer needed
  - Delete the entire file

## Step by Step Tasks

IMPORTANT: Execute every step in order, top to bottom.

### 1. Remove build script and binary bundling configuration

- Update `package.json` to remove binary copy script from build command
- Change build script from `"build": "next build && (node scripts/copy-yt-dlp-binary.js || true)"` to `"build": "next build"`
- Add `@ybd-project/ytdl-core` as a dependency (improved fork of ytdl-core)
- Keep `@distube/ytdl-core` as fallback option

### 2. Simplify Next.js configuration

- Update `next.config.ts` to remove all binary bundling configurations
- Remove `serverExternalPackages: ['youtube-dl-exec']`
- Remove `outputFileTracingIncludes` section (binary file tracing)
- Remove `webpack` configuration for youtube-dl-exec
- Keep only the `images` configuration for YouTube thumbnails

### 3. Update YouTube downloader to use pure JavaScript solution

- Update `src/lib/dashboard/youtube-downloader.ts`:
  - Remove `import youtubedl from 'youtube-dl-exec'`
  - Add `import ytdl from '@ybd-project/ytdl-core'` or `ytdl-core`
  - Remove `downloadWithYoutubeDlExec()` function entirely (lines 70-139)
  - Remove `downloadWithYtDlp()` function entirely (lines 254-295)
  - Rename `downloadWithYtdlCore()` to `downloadWithYbdYtdlCore()` and make it primary
  - Update strategy selection logic to prioritize pure JS solutions
  - Remove all binary path detection and configuration

### 4. Implement improved ytdl-core download strategy

- Create new `downloadWithYbdYtdlCore()` function using `@ybd-project/ytdl-core`
- Add better error handling for YouTube bot detection
- Implement cookie/agent rotation if needed for better reliability
- Keep `@distube/ytdl-core` as secondary fallback
- Add proper logging for debugging in production

### 5. Delete unnecessary files

- Delete `scripts/copy-yt-dlp-binary.js` (no longer needed)
- Optionally remove `youtube-dl-exec` from node_modules (will happen on next install)

### 6. Test build locally

- Run `pnpm install` to install `@ybd-project/ytdl-core`
- Run `pnpm build` to verify build succeeds without errors
- Check that no binary copy warnings appear
- Verify `.next/` build output doesn't include binary files

### 7. Test download functionality locally

- Start production server with `pnpm start`
- Test video download from YouTube
- Verify downloads work with pure JS solution
- Check console for any errors or warnings

### 8. Deploy to Vercel and validate

- Commit all changes
- Push to GitHub to trigger Vercel deployment
- Verify build succeeds on Vercel
- Test video analysis feature on production URL
- Check Vercel logs for successful downloads

## Validation Commands

Execute every command to validate the bug is fixed with zero regressions.

**Clean and Install Dependencies:**
```bash
# Remove node_modules and reinstall
rm -rf node_modules
pnpm install

# Verify @ybd-project/ytdl-core is installed
pnpm list @ybd-project/ytdl-core
```

**Build Validation:**
```bash
# Build the application
pnpm build

# Verify build succeeds without script errors
echo $?  # Should output 0 (success)

# Verify no binary files in build output
find .next -name "yt-dlp*" -type f
# Should return empty (no binaries)

# Check build size (should be smaller without binary)
du -sh .next/
```

**Local Production Test:**
```bash
# Start production server
pnpm start

# In another terminal, check if server started
curl http://localhost:3000/api/health
```

**Manual Browser Testing:**
```
1. Open http://localhost:3000/dashboard/competitors
2. Scrape ads for a competitor
3. Click "Analyze" on a YouTube video ad
4. Verify video downloads and analysis completes
5. Check browser console for errors
6. Check terminal logs for download success
```

**Vercel Deployment Validation:**
```bash
# Commit and push changes
git add .
git commit -m "fix: Switch from youtube-dl-exec to pure JS ytdl-core for Vercel compatibility"
git push origin main

# After deployment:
# 1. Check Vercel deployment logs for build success
# 2. Visit production URL
# 3. Test video analysis feature
# 4. Check Vercel function logs for successful downloads
```

**Regression Testing:**
```bash
# Verify TypeScript compilation
pnpm tsc --noEmit

# Verify linting
pnpm lint

# Test local development still works
pnpm dev
# Navigate to http://localhost:3000 and verify app loads
```

## Notes

**Why Pure JavaScript Solution is Better:**

1. **No Binary Dependencies:** Pure JS works in all serverless environments
2. **Smaller Bundle Size:** No 30MB binary to deploy
3. **Better Reliability:** No file system or permission issues
4. **Easier Debugging:** JavaScript errors are clearer than binary spawn errors
5. **Vercel Optimized:** Recommended approach per official discussions

**About @ybd-project/ytdl-core vs ytdl-core:**

- `@ybd-project/ytdl-core` is an improved fork with:
  - Better YouTube restriction bypass
  - Faster download speeds
  - More stable API
  - Active maintenance
- Fully compatible drop-in replacement for `ytdl-core`
- Recommended by Vercel community for serverless use

**Potential Limitations:**

- **YouTube Rate Limiting:** Pure JS solutions may face rate limits
  - Solution: Implement request throttling and retry logic
  - Add cookie/agent rotation if needed

- **Bot Detection:** YouTube may block some requests
  - Solution: Use both `@ybd-project/ytdl-core` and `@distube/ytdl-core` as fallbacks
  - Implement proper User-Agent headers

- **Large Videos:** Memory constraints in serverless
  - Solution: Stream directly to Gemini API instead of saving to disk
  - Use Buffer for smaller videos only

**Memory vs Disk Storage:**

The document recommends using Buffer/memory instead of `/tmp` disk:
- Faster processing
- No disk space limits
- Automatic cleanup
- However, our current implementation saves to `/tmp` for Gemini upload
- This is acceptable as long as we clean up after upload

**Future Improvements:**

1. Implement direct streaming to Gemini (if API supports it)
2. Add cookie/agent rotation for better reliability
3. Consider adding external video download API as ultimate fallback
4. Monitor YouTube API changes and update libraries regularly

**Success Criteria:**

- ✅ Build succeeds on Vercel without errors
- ✅ No MODULE_NOT_FOUND errors
- ✅ YouTube downloads work in production
- ✅ No native binary dependencies
- ✅ Smaller deployment bundle
- ✅ Local development unaffected
