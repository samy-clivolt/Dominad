# Bug: Image Ad Analysis Fetch Failed Due to Malformed URL

## Bug Description
The image ad analysis is failing with a `fetch failed` error and DNS resolution error (`ENOTFOUND api`). The error occurs when trying to fetch an image for analysis, specifically when the image URL is a relative proxy URL like `/api/proxy-image?url=...`. The tool incorrectly handles these relative URLs, resulting in malformed URLs that cannot be resolved.

## Problem Statement
The `fetchImageAsBase64` function in `image-ad-analysis.ts` incorrectly handles relative proxy URLs. When it receives a URL like `/api/proxy-image?url=...`, the current logic tries to prepend the base URL but fails, resulting in fetch requests to invalid hostnames like `api` instead of proper URLs.

## Solution Statement
Fix the URL construction logic in `fetchImageAsBase64` to properly handle:
1. Absolute URLs (https://example.com/image.jpg) - use as-is
2. Relative proxy URLs (/api/proxy-image?url=...) - properly prepend the base URL
3. URLs that need proxying - correctly construct the full proxy URL

The key is to check if the URL is already relative (starts with '/') before applying proxy logic, and ensure proper base URL construction.

## Steps to Reproduce
1. Open the Dominad dashboard
2. Navigate to a competitor's detail page with image ads
3. Click on an image ad to open the AdDetailDialog
4. Click the "Analyze Ad" button for an image ad
5. Observe the 500 error with "Failed to fetch image: fetch failed"

## Root Cause Analysis
The root cause is in the `fetchImageAsBase64` function at line 50-52 of `image-ad-analysis.ts`:

```typescript
const urlToFetch = needsProxy(imageUrl)
  ? `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}${getProxiedUrl(imageUrl)}`
  : imageUrl;
```

The issue is:
1. When `imageUrl` is already a relative proxy URL like `/api/proxy-image?url=...`
2. The `needsProxy()` function checks the URL and returns false (because it's not a full URL from restricted domains)
3. But the `getProxiedUrl()` might still be called, creating double-proxy situations
4. The URL construction logic doesn't properly handle relative URLs that are already proxy URLs

## Relevant Files
Use these files to fix the bug:

- `src/mastra/tools/image-ad-analysis.ts` - Contains the broken `fetchImageAsBase64` function that needs fixing
- `src/lib/dashboard/image-proxy-utils.ts` - Contains utility functions for proxy URL handling that should be used properly
- `src/app/api/analyze-image-ad/route.ts` - The API endpoint that calls the image analysis tool

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Fix the fetchImageAsBase64 Function Logic
- Open `src/mastra/tools/image-ad-analysis.ts`
- Replace the entire `fetchImageAsBase64` function (lines 46-68) with the following corrected implementation:

```typescript
async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  try {
    let urlToFetch: string;

    // Check if this is already a relative URL (proxy URL)
    if (imageUrl.startsWith('/')) {
      // This is already a relative proxy URL, need to prepend the base URL
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      urlToFetch = `${baseUrl}${imageUrl}`;
    } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      // This is an absolute URL
      if (needsProxy(imageUrl)) {
        // Need to proxy this URL
        const proxyPath = getProxiedUrl(imageUrl);
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        urlToFetch = `${baseUrl}${proxyPath}`;
      } else {
        // Use the URL as-is
        urlToFetch = imageUrl;
      }
    } else {
      // Invalid URL format
      throw new Error(`Invalid image URL format: ${imageUrl}`);
    }

    console.log('Fetching image from:', urlToFetch);
    const response = await fetch(urlToFetch);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';

    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error fetching image:', error);
    throw new Error(`Failed to fetch image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
```

### 2. Update the Helper Functions to Better Handle Proxy URLs
- Still in `src/mastra/tools/image-ad-analysis.ts`
- Update the `needsProxy` function (lines 19-33) to better handle relative URLs:

```typescript
function needsProxy(url: string): boolean {
  // If it's already a proxy URL, don't proxy again
  if (url.startsWith('/api/proxy-image')) {
    return false;
  }

  // URLs from Google's TPC domain need proxying due to CORS
  if (url.includes('tpc.googlesyndication.com')) {
    return true;
  }
  // Apify preview URLs don't need proxying (they're already served from our domain)
  if (url.includes('/api/preview/')) {
    return false;
  }
  // Google storage URLs need proxying
  if (url.includes('googleusercontent.com') || url.includes('googlestorage.com')) {
    return true;
  }
  return false;
}
```

### 3. Add Logging for Debugging
- Add more detailed logging to help debug URL issues in the future
- In the `execute` function of the tool (around line 94), add logging:

```typescript
console.log('Starting image analysis for URL:', imageUrl);
```

### 4. Test the Fix Locally
- Start the development server with `pnpm dev`
- Navigate to a competitor page with image ads
- Open an image ad detail dialog
- Click "Analyze Ad" button
- Verify the analysis completes successfully
- Check console logs to ensure URLs are being constructed correctly

### 5. Test Various URL Formats
Test with different URL formats to ensure all cases work:
- Relative proxy URL: `/api/proxy-image?url=https%3A%2F%2Ftpc.googlesyndication.com%2F...`
- Absolute Google URL: `https://tpc.googlesyndication.com/...`
- Regular image URL: `https://example.com/image.jpg`
- Ensure no double-proxying occurs

### 6. Verify Error Handling
- Test with an invalid image URL to ensure error handling works
- Check that error messages are descriptive and helpful
- Verify that the UI displays appropriate error messages

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm dev` - Start the development server
- `pnpm build` - Ensure the build completes without TypeScript errors
- `pnpm lint` - Run linting to ensure code quality
- Manual test: Open an image ad with proxy URL and click "Analyze Ad" - should complete successfully
- Manual test: Open an image ad with direct URL and click "Analyze Ad" - should complete successfully
- Manual test: Check browser console for proper URL construction logs
- Manual test: Verify image analysis results are stored and displayed correctly
- Check network tab: Ensure `/api/proxy-image` requests return 200 status
- Check server logs: Ensure no "ENOTFOUND" errors appear

## Notes
- The fix ensures that relative URLs (already proxied) are properly handled by prepending the base URL
- The solution prevents double-proxying by checking if a URL is already a proxy URL
- Better error messages help with debugging URL-related issues in the future
- The NEXT_PUBLIC_APP_URL environment variable should be set in production to the actual domain
- Consider adding URL validation earlier in the pipeline (in the API route) to catch issues sooner