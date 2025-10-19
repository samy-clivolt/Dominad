# Bug: Image Proxy Using Wrong Environment Variable Name

## Bug Description
In production, the image analysis feature is failing because the `image-ad-analysis.ts` tool is looking for a non-existent environment variable `NEXT_PUBLIC_APP_URL` instead of the actual configured variable `NEXT_PUBLIC_SITE_URL`. This causes the code to fall back to `http://localhost:3000`, which fails in production with `ECONNREFUSED 127.0.0.1:3000`.

The production environment has `NEXT_PUBLIC_SITE_URL=https://dominad.vercel.app` correctly set, but the code never reads it.

## Problem Statement
The image analysis tool uses the wrong environment variable name (`NEXT_PUBLIC_APP_URL`) instead of the correct one (`NEXT_PUBLIC_SITE_URL`) that is actually configured in production.

## Solution Statement
Fix the environment variable name in the image-ad-analysis tool to use `NEXT_PUBLIC_SITE_URL` instead of `NEXT_PUBLIC_APP_URL`, ensuring consistency across the codebase.

## Steps to Reproduce
1. Deploy the application to Vercel with `NEXT_PUBLIC_SITE_URL=https://dominad.vercel.app`
2. Navigate to a competitor detail page with image ads
3. Click on an image ad to trigger analysis
4. Observe the error in logs: `Error: connect ECONNREFUSED 127.0.0.1:3000`

## Root Cause Analysis
The root cause is a simple environment variable name mismatch:
- `src/lib/auth/actions.ts` correctly uses `NEXT_PUBLIC_SITE_URL` (line 30)
- `src/mastra/tools/image-ad-analysis.ts` incorrectly uses `NEXT_PUBLIC_APP_URL` (lines 58 and 65)
- The variable `NEXT_PUBLIC_APP_URL` was never created or documented
- Production has `NEXT_PUBLIC_SITE_URL=https://dominad.vercel.app` correctly configured

## Relevant Files
Use these files to fix the bug:

- `src/mastra/tools/image-ad-analysis.ts` - Fix the environment variable name (lines 58 and 65)
- `src/lib/utils.ts` - Create a centralized helper function for getting the base URL
- `.env.example` - Document the correct environment variable

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create a centralized URL helper function
- Add a new utility function in `src/lib/utils.ts` called `getBaseUrl()`
- This function should:
  ```typescript
  export function getBaseUrl(): string {
    // In production, use NEXT_PUBLIC_SITE_URL
    if (process.env.NEXT_PUBLIC_SITE_URL) {
      return process.env.NEXT_PUBLIC_SITE_URL;
    }

    // Fallback for Vercel deployments without explicit URL
    if (process.env.VERCEL_URL) {
      return `https://${process.env.VERCEL_URL}`;
    }

    // Local development fallback
    return `http://localhost:${process.env.PORT || 3000}`;
  }
  ```

### Step 2: Update the image-ad-analysis tool
- Import the `getBaseUrl()` helper function from `@/lib/utils`
- Replace line 58: `const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';`
  with: `const baseUrl = getBaseUrl();`
- Replace line 65: `const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';`
  with: `const baseUrl = getBaseUrl();`
- Remove all references to `NEXT_PUBLIC_APP_URL`

### Step 3: Update environment documentation
- Update `.env.example` to add documentation for `NEXT_PUBLIC_SITE_URL`:
  ```
  # Application URL Configuration
  # Required for image proxy and authentication redirects
  # In production: Set to your deployment URL (e.g., https://dominad.vercel.app)
  # Vercel: Automatically detected if not set (uses VERCEL_URL)
  # Local: Defaults to http://localhost:3000
  NEXT_PUBLIC_SITE_URL=
  ```

### Step 4: Verify consistency across codebase
- Check that all files use `NEXT_PUBLIC_SITE_URL` consistently
- Ensure no references to `NEXT_PUBLIC_APP_URL` remain

### Step 5: Test the fix
- Test locally without setting `NEXT_PUBLIC_SITE_URL` (should use localhost:3000)
- Test locally with `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
- Deploy to a Vercel preview branch and verify image analysis works

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm dev` - Start the development server
- Test image analysis locally by clicking on an image ad
- `grep -r "NEXT_PUBLIC_APP_URL" src/` - Verify no references remain
- `grep -r "NEXT_PUBLIC_SITE_URL" src/` - Verify consistent usage
- `pnpm build` - Ensure the build succeeds without errors
- `pnpm lint` - Verify no linting errors introduced
- Deploy to Vercel and test image analysis in production with actual ads

## Notes
- This is a simple variable name mismatch that went unnoticed
- The production environment already has the correct variable (`NEXT_PUBLIC_SITE_URL=https://dominad.vercel.app`)
- No infrastructure or deployment configuration changes needed
- The fix ensures consistency with the auth module which already uses `NEXT_PUBLIC_SITE_URL`
- Creating a centralized `getBaseUrl()` helper prevents future inconsistencies