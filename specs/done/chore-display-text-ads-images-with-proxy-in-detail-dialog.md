# Chore: Display TEXT ads images using proxy in AdDetailDialog

## Chore Description
Currently, when opening TEXT ads in the AdDetailDialog, the images are displayed directly from their original URLs without using the proxy, which causes CORS errors for Google Ads preview images from `tpc.googlesyndication.com`.

The proxy implementation has already been added and is working in the AdTimeline's AdCard components. The `apify-transformer.ts` already generates proxied URLs for TEXT ads during data transformation. However, the AdDetailDialog and VariationsCarousel components need to be updated to properly use these proxied URLs for TEXT ads, especially when displaying variations.

## Relevant Files
Use these files to resolve the chore:

**Files to modify:**
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Currently displays images without considering if they need proxying for TEXT ads (lines 438-459)
- `src/components/dashboard/ads/VariationsCarousel.tsx` - Displays variation images without proxy consideration for TEXT ads (lines 109-129)

**Files for reference (already have proxy implementation):**
- `src/lib/dashboard/image-proxy-utils.ts` - Contains utility functions for proxy URL generation and validation
- `src/lib/dashboard/apify-transformer.ts` - Already generates proxied URLs for TEXT ads (lines 308-321)
- `src/components/dashboard/competitor-detail/AdCard.tsx` - Already working correctly with images

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update AdDetailDialog to use proxied URLs for TEXT ads
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Import the proxy utility functions: `import { generateProxyUrl, shouldProxyUrl } from '@/lib/dashboard/image-proxy-utils';`
- In the media display section for non-video ads (around lines 437-459):
  - When displaying images for TEXT ads (`ad.adType === 'text'`), check if the imageUrl needs proxying
  - Apply proxy to the imageUrl before rendering if needed
  - Also apply proxy to the fallbackImageUrl if it exists
- Update the image src to use the proxied URL:
  ```typescript
  const displayImageUrl = ad.adType === 'text' && (ad.imageUrl || fallbackImageUrl) && shouldProxyUrl(ad.imageUrl || fallbackImageUrl || '')
    ? generateProxyUrl(ad.imageUrl || fallbackImageUrl || '')
    : (ad.imageUrl || fallbackImageUrl);
  ```

### Step 2: Update VariationsCarousel to use proxied URLs for TEXT ads
- Open `src/components/dashboard/ads/VariationsCarousel.tsx`
- Import the proxy utility functions: `import { generateProxyUrl, shouldProxyUrl } from '@/lib/dashboard/image-proxy-utils';`
- In the image display section (around lines 109-129):
  - Add logic to check if we're displaying a TEXT ad variation that needs proxying
  - Apply proxy to variation images that need it
- Update the image src logic:
  ```typescript
  const imageUrl = currentVariation.imageUrl || currentVariation.logoUri;
  const displayImageUrl = isTextAd && imageUrl && shouldProxyUrl(imageUrl)
    ? generateProxyUrl(imageUrl)
    : imageUrl;
  ```
- Use `displayImageUrl` in the img src attribute

### Step 3: Ensure proper handling of proxied preview URLs
- In AdDetailDialog, verify that when a TEXT ad already has a proxied imageUrl from the transformer, it's not double-proxied
- Add a check to avoid double-proxying URLs that are already proxied (URLs starting with `/api/proxy-image`)
- Update the logic to handle both cases:
  - Ad.imageUrl is already proxied (from transformer)
  - Ad.imageUrl needs proxying (edge case or fallback URLs)

### Step 4: Test error handling with proxied images
- Ensure the existing onError handlers in both components work correctly with proxied URLs
- Add appropriate console warnings for debugging when proxied images fail to load
- Verify fallback behavior still works when proxy fails

### Step 5: Add consistency across all image displays
- Make sure both the main image in AdDetailDialog and variation images in VariationsCarousel use the same proxy logic
- Ensure TEXT ads with multiple variations all display correctly with proxied images

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start the development server
- `pnpm build` - Build the application to ensure no TypeScript errors
- `pnpm lint` - Run linter to check for code quality issues

Then manually test:
1. Navigate to `/dashboard/competitors/[id]` with a competitor that has TEXT ads
2. Click on a TEXT ad to open the AdDetailDialog
3. Verify the main image loads without CORS errors
4. If the ad has variations, navigate through them using the carousel
5. Verify all variation images load correctly through the proxy
6. Open browser DevTools Network tab and confirm images load via `/api/proxy-image?url=...`
7. Test IMAGE and VIDEO ads to ensure they still work correctly (no regression)
8. Test error cases by temporarily breaking the proxy endpoint to ensure graceful degradation

## Notes
- The apify-transformer already generates proxied URLs for TEXT ads, so most ads should already have proxied URLs in their imageUrl field
- However, fallback URLs and variation images might not be proxied, so we need to handle those cases
- Be careful not to double-proxy URLs that are already proxied (check if URL starts with `/api/proxy-image`)
- The proxy only works for `tpc.googlesyndication.com` domains as configured in the image-proxy-utils
- Maintain consistency with how AdCard displays images in the timeline view
- Preserve all existing error handling and fallback behavior