# Bug: Image Ads Not Displaying Images

## Bug Description
When scraping image ads from Google Ads via Apify, the images are not displaying in either the AdCard component or the AdDetailDialog component. The data shows that image URLs are available from the Apify response (as seen in `logs/img-scraper/previewUrl.json`), with variations containing `imageUrl` fields pointing to Google's encrypted TPC CDN URLs. However, these images are not showing up in the UI components.

## Problem Statement
The root issue is in the data transformation pipeline. The `transformApifyCreativeToAds` function in `apify-transformer.ts` is currently filtering out non-VIDEO format ads (line 165), which means IMAGE and TEXT format ads are being completely skipped during the transformation process. This results in no IMAGE ads being stored in the database, even though the Apify scraper is successfully fetching them.

## Solution Statement
Remove the VIDEO-only filter in the transformation pipeline to allow processing of all ad formats (TEXT, IMAGE, VIDEO). Additionally, ensure that the image URLs from variations are properly mapped to the `imageUrl` field in the transformed Ad objects, with appropriate proxy handling for CORS-restricted domains.

## Steps to Reproduce
1. Navigate to the Competitors page in the dashboard
2. Click "Scrape Google Ads" for a competitor
3. Select IMAGE format in the ad format selector
4. Run the scrape operation
5. View the competitor detail page
6. Observe that no image ads are displayed, despite the scraper successfully fetching IMAGE format data

## Root Cause Analysis
The `transformApifyCreativeToAds` function (line 165 in `apify-transformer.ts`) has a VIDEO-only filter that returns an empty array for all non-VIDEO creatives:

```typescript
if (creative.format !== 'VIDEO') {
  console.warn(`Skipping non-video creative: ${creative.creativeId}`, {
    format: creative.format,
    creativeId: creative.creativeId,
  });
  return []; // Return empty array for non-video creatives
}
```

This was likely implemented when the system was focused on YouTube video ads only, but now that IMAGE and TEXT ad scraping has been added, this filter prevents these ads from being processed and stored.

Additionally, the function `transformApifyCreative` (used for normalized schema) does support all formats but is only used in certain code paths, creating an inconsistency in the data flow.

## Relevant Files
Use these files to fix the bug:

- `src/lib/dashboard/apify-transformer.ts` - Contains the VIDEO-only filter that needs to be removed and image URL mapping logic that needs adjustment
- `src/lib/dashboard/image-proxy-utils.ts` - Contains proxy utilities for handling CORS-restricted image URLs
- `src/components/dashboard/competitor-detail/AdCard.tsx` - UI component that displays ad cards with images
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Dialog component that shows detailed ad information including images
- `src/app/api/scrape-google-ads/route.ts` - API endpoint that handles the scraping process and uses the transformer

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Remove VIDEO-only filter in transformApifyCreativeToAds
- Open `src/lib/dashboard/apify-transformer.ts`
- Remove lines 164-171 that filter out non-VIDEO formats
- Keep the YouTube URL validation (lines 173-182) but only apply it to VIDEO format ads
- Ensure all formats (TEXT, IMAGE, VIDEO) can be processed

### Step 2: Fix image URL mapping for IMAGE format ads
- In the same `transformApifyCreativeToAds` function
- Update the IMAGE format handling (lines 297-306) to properly use variation imageUrl
- Ensure the first variation's imageUrl is used as the primary image source
- Apply proxy for CORS-restricted domains using `shouldProxyUrl` and `generateProxyUrl`

### Step 3: Fix image URL mapping for TEXT format ads
- Update TEXT format handling (lines 307-321) to properly handle variation imageUrls
- For TEXT ads with images, prioritize variation.imageUrl over previewUrl
- Apply proxy logic consistently for CORS-restricted URLs

### Step 4: Update ad-transformer.ts for consistency
- Open `src/lib/dashboard/ad-transformer.ts`
- In the `transformCreativeToAd` function (lines 20-70)
- Ensure imageUrl is properly mapped from variations for IMAGE and TEXT ads
- Add proxy logic if needed for the transformation

### Step 5: Verify AdCard component handles proxied URLs correctly
- Check `src/components/dashboard/competitor-detail/AdCard.tsx`
- Verify the proxy logic is applied correctly (lines 71-73)
- Ensure fallback handling works for failed image loads

### Step 6: Verify AdDetailDialog component handles proxied URLs correctly
- Check `src/components/dashboard/ads/AdDetailDialog.tsx`
- Verify proxy logic for IMAGE and TEXT ads (lines 546-557)
- Ensure the media section properly displays images for all ad formats

### Step 7: Test the complete flow
- Run the development server
- Navigate to Competitors page
- Scrape Google Ads with IMAGE format selected
- Verify images are now displayed in AdCard components
- Click on an image ad to open AdDetailDialog
- Verify images are displayed in the detail view

### Step 8: Test with different ad formats
- Test TEXT ads with images
- Test IMAGE ads
- Test VIDEO ads (ensure they still work)
- Verify all formats display correctly

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm dev` - Start the development server
- Navigate to `/dashboard/competitors` and test scraping IMAGE format ads
- Verify images display in AdCard components on competitor detail page
- Verify images display in AdDetailDialog when clicking on ads
- Check browser console for any image loading errors
- `pnpm build` - Ensure the build completes without TypeScript errors
- `pnpm lint` - Ensure no linting errors are introduced

## Notes
- The system uses a normalized database schema with `ad_creatives`, `ad_variations`, and `ad_region_stats` tables
- The `transformApifyCreativeToAds` function is used for backward compatibility with the legacy Ad format
- Image URLs from Google's TPC CDN (encrypted-tbn*.gstatic.com) need CORS proxy handling
- The Apify scraper provides image URLs in the `variations[].imageUrl` field for IMAGE and TEXT ads
- The proxy endpoint `/api/proxy-image` is already implemented and working