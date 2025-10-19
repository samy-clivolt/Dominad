# Chore: Implement CORS Proxy for Google Ads Preview Images

## Chore Description
The application displays Google Ads previews fetched from the Apify API. Text ads (format='TEXT') have preview URLs pointing to `https://tpc.googlesyndication.com/archive/simgad/XXXXX` which contain visual previews of how text ads appear on Google. These images fail to load in the browser due to CORS restrictions - the Google servers don't send the required `Access-Control-Allow-Origin` header.

We need to implement a server-side proxy endpoint that:
1. Fetches these images on the server (bypassing CORS restrictions)
2. Returns them to the client with proper headers
3. Handles caching for performance
4. Validates URLs for security
5. Provides graceful error handling

## Relevant Files
Use these files to resolve the chore:

**Files to modify:**
- `src/lib/dashboard/apify-transformer.ts` - Currently sets imageUrl to previewUrl for TEXT ads (lines 306-315). Needs to be updated to use the proxy endpoint URL instead
- `src/components/dashboard/competitor-detail/AdCard.tsx` - Displays ad images with <img> tags (lines 98-174). Currently tries to load images directly, needs no changes as it will receive proxied URLs
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Also displays ad preview images, may need similar updates
- `src/components/dashboard/ads/VariationsCarousel.tsx` - Displays variation images if it exists, may need updates

**New files to create:**
- `src/app/api/proxy-image/route.ts` - New API endpoint for proxying images
- `src/lib/dashboard/image-proxy-utils.ts` - Utility functions for URL validation and proxy URL generation

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create the image proxy utility functions
- Create `src/lib/dashboard/image-proxy-utils.ts`
- Add function `isValidApifyImageUrl(url: string): boolean` to validate that URLs are from trusted Apify domains (tpc.googlesyndication.com)
- Add function `generateProxyUrl(originalUrl: string): string` to generate the proxy endpoint URL from the original image URL
- Add function `extractOriginalUrl(proxyUrl: string): string | null` to safely extract and validate the original URL from proxy request

### Step 2: Create the proxy API endpoint
- Create `src/app/api/proxy-image/route.ts` with a GET handler
- Extract the image URL from query parameters (e.g., `?url=encoded_url`)
- Validate the URL using `isValidApifyImageUrl` to ensure it's from tpc.googlesyndication.com
- Fetch the image from the original URL using server-side fetch
- Handle errors gracefully (return 404 for not found, 400 for invalid URLs, 500 for server errors)
- Set proper response headers including:
  - Content-Type based on the fetched image
  - Cache-Control headers for browser caching (e.g., 1 hour)
  - Remove any CORS-related headers from the original response
- Stream the image data back to the client

### Step 3: Update the Apify transformer for TEXT ads
- Modify `src/lib/dashboard/apify-transformer.ts`
- Import the `generateProxyUrl` function from image-proxy-utils
- Update the logic for TEXT ads (around lines 306-315) to wrap previewUrl with the proxy:
  - Instead of `imageUrl = creative.previewUrl`
  - Use `imageUrl = generateProxyUrl(creative.previewUrl)` when previewUrl contains tpc.googlesyndication.com
- Do the same in the normalized schema transformation function (around lines 563-566)

### Step 4: Update AdDetailDialog component if needed
- Check `src/components/dashboard/ads/AdDetailDialog.tsx` for any direct usage of previewUrl
- If it displays preview images separately from the ad.imageUrl, update to use proxy URLs
- Ensure error handling works with the proxy endpoint

### Step 5: Update VariationsCarousel component if needed
- Check `src/components/dashboard/ads/VariationsCarousel.tsx` for image display logic
- If it uses variation.imageUrl or previewUrl directly, ensure TEXT ads use proxied URLs
- Test that all variation images load correctly

### Step 6: Add error handling and fallback behavior
- Ensure AdCard component's existing error handling (onError) works with proxy URLs
- Add console logging for debugging proxy failures
- Verify fallback to logoUri or placeholder still works if proxy fails

### Step 7: Test the implementation
- Run the development server
- Navigate to a competitor detail page with TEXT ads
- Verify that TEXT ad preview images now load successfully
- Check browser network tab to confirm images are loaded via /api/proxy-image
- Test error cases (invalid URLs, network failures)
- Verify IMAGE and VIDEO ads still work as before

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start the development server
- `pnpm build` - Build the application to ensure no TypeScript errors
- `pnpm lint` - Run linter to check for code quality issues

Then manually test:
1. Navigate to `/dashboard/competitors/[id]` with a competitor that has TEXT ads
2. Verify TEXT ad preview images load without CORS errors
3. Open browser DevTools Network tab and confirm images load via `/api/proxy-image?url=...`
4. Click on a TEXT ad to open AdDetailDialog and verify preview images work there
5. Test IMAGE and VIDEO ads to ensure they still work correctly
6. Test with a slow network connection to verify loading states work

## Notes
- The proxy endpoint should only accept URLs from tpc.googlesyndication.com to prevent abuse
- Consider implementing rate limiting in the future if the proxy gets heavy usage
- Cache headers are important for performance - Google's preview images don't change frequently
- The proxy should preserve the original image format (JPEG, PNG, etc.) by passing through the Content-Type header
- Security is critical - never proxy arbitrary URLs, always validate the domain
- Consider adding request logging for monitoring and debugging purposes
- The transformer already handles fallback to logoUri for TEXT ads if previewUrl fails