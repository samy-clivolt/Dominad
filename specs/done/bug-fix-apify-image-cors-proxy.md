# Bug: Fix CORS issues with Apify image URLs in ad displays

## Bug Description
Images from Apify API (`api.apify.com`) are not displaying in the AdCard and AdDetailDialog components due to CORS (Cross-Origin Resource Sharing) restrictions. The current image proxy only supports `tpc.googlesyndication.com` domains, but Apify provides preview images from their own domain (`api.apify.com/v2/key-value-stores/*`). This results in broken images for ads, particularly affecting the preview URLs that are essential for displaying ad creatives.

Expected behavior: All ad images should display correctly regardless of their source domain (Apify or Google TPC).
Actual behavior: Images from `api.apify.com` fail to load due to CORS errors, showing broken image placeholders instead.

## Problem Statement
The image proxy endpoint (`/api/proxy-image/route.ts`) and its utility functions (`image-proxy-utils.ts`) only allow proxying images from `tpc.googlesyndication.com`. When ads contain preview URLs from `api.apify.com`, these images fail to load in the browser due to CORS restrictions, resulting in a degraded user experience where users cannot see the ad creatives.

## Solution Statement
Extend the image proxy to support `api.apify.com` domains by adding it to the allowed domains list. This will enable the proxy to fetch images from Apify's servers and serve them to the client without CORS restrictions. Additionally, ensure proper error handling for image loading failures with graceful fallbacks.

## Steps to Reproduce
1. Navigate to the competitors page in the dashboard
2. Click on a competitor that has ads scraped from Apify
3. Observe that some ad cards show broken image placeholders
4. Open the browser console and see CORS errors for `api.apify.com` URLs
5. Click on an ad to open AdDetailDialog and observe the same issue

## Root Cause Analysis
The root cause is the restrictive domain validation in `image-proxy-utils.ts`. The `isValidApifyImageUrl` function only allows `tpc.googlesyndication.com` in its allowed domains list (line 24-26). When the application encounters images from `api.apify.com`, they are not proxied and attempt to load directly, triggering CORS errors since `api.apify.com` doesn't include the necessary CORS headers for client-side access.

The issue manifests in multiple places:
- AdCard component doesn't proxy Apify preview URLs
- AdDetailDialog doesn't proxy Apify preview URLs
- VariationsCarousel doesn't proxy Apify preview URLs
- The apify-transformer correctly identifies these URLs but they fail at display time

## Relevant Files
Use these files to fix the bug:

- `src/lib/dashboard/image-proxy-utils.ts` - Contains domain validation logic that needs to be extended to support `api.apify.com`
- `src/app/api/proxy-image/route.ts` - The proxy endpoint that fetches and serves images (already properly implemented, just needs domain allowlist update)
- `src/components/dashboard/competitor-detail/AdCard.tsx` - Component displaying ad cards (already using proxy but needs to handle Apify URLs)
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Dialog showing ad details (already has proxy logic but needs to handle Apify URLs)
- `src/components/dashboard/ads/VariationsCarousel.tsx` - Carousel for ad variations (already has proxy logic but needs to handle Apify URLs)
- `src/lib/dashboard/apify-transformer.ts` - Transforms Apify data (already handling URLs correctly, no changes needed)

## Step by Step Tasks

### 1. Update the image proxy utils to support Apify domains
- Open `src/lib/dashboard/image-proxy-utils.ts`
- Add `api.apify.com` to the `allowedDomains` array in `isValidApifyImageUrl` function (line 24-26)
- Add `api.apify.com` to the `corsRestrictedDomains` array in `shouldProxyUrl` function (line 103-105)
- Update the JSDoc comment on line 8 to reflect that both domains are now supported

### 2. Enhance AdCard image handling for all ad types
- Open `src/components/dashboard/competitor-detail/AdCard.tsx`
- Import proxy utilities at the top: `import { generateProxyUrl, shouldProxyUrl } from '@/lib/dashboard/image-proxy-utils';`
- Update the image rendering logic for IMAGE ads (around line 118-136) to check if URL needs proxying
- Update the image rendering logic for other ad types (around line 165-174) to check if URL needs proxying
- Ensure all img tags use the proxied URL when needed

### 3. Enhance AdDetailDialog image handling
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- The component already imports and uses proxy utilities correctly for TEXT ads
- Extend the same proxy logic to IMAGE ads (around line 439-481)
- Add proxy check for IMAGE format ads similar to TEXT ads

### 4. Verify VariationsCarousel handles all image URLs
- Open `src/components/dashboard/ads/VariationsCarousel.tsx`
- The component already has proxy logic for TEXT ads
- Extend the proxy logic to also handle IMAGE ads with Apify URLs (around line 110-149)
- Ensure both `imageUrl` and `logoUri` fields are checked for proxy requirements

### 5. Add comprehensive error handling and logging
- In AdCard, enhance the error handling in the `onError` callbacks to log the original URL
- In AdDetailDialog, enhance the error handling to log both original and proxied URLs
- In VariationsCarousel, ensure error logging includes context about which variation failed

### 6. Test the implementation
- Create a test script to verify proxy functionality with both domains
- Test with actual Apify data to ensure images load correctly
- Verify fallback behavior when images fail to load

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm dev` - Start the development server
- `pnpm build` - Ensure the build completes without TypeScript errors
- `pnpm lint` - Verify no linting errors are introduced
- Manual testing steps:
  1. Navigate to `/dashboard/competitors`
  2. Click on a competitor with Apify-sourced ads
  3. Verify all ad images display correctly (no broken images)
  4. Open browser DevTools Network tab and verify proxy requests for `api.apify.com` URLs
  5. Click on an ad to open AdDetailDialog and verify images display
  6. Navigate through variations in the carousel and verify all images load
  7. Check browser console for any CORS errors (there should be none)
  8. Test with a competitor that has TEXT, IMAGE, and VIDEO ads to ensure all formats work

## Notes
- The proxy already has proper error handling, timeout settings, and cache headers configured
- The proxy validates URLs to prevent abuse, so we're only adding trusted Apify domains
- This fix maintains backward compatibility with existing `tpc.googlesyndication.com` images
- The solution is minimal and surgical, only extending the domain allowlist without changing core proxy logic
- Consider monitoring proxy usage after deployment to ensure Apify rate limits are respected
- The fix will immediately improve user experience by displaying all ad creatives properly