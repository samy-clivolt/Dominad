# Chore: Use Variation imageUrl Instead of previewUrl for Ad Display

## Chore Description
When displaying ads in the AdTimeline and other components, we want to show the first imageUrl from the first variation instead of the previewUrl (which contains an Apify link). This applies to both IMAGE and TEXT ads. When an ad has multiple variations, we should always display only the image using the first variation's imageUrl. This will provide a cleaner, more direct image display without relying on external Apify URLs.

Based on the example provided (`logs/img-scraper/previewUrl.json`), we can see that IMAGE ads have variations with direct `imageUrl` fields that point to Google's encrypted image URLs (e.g., `https://encrypted-tbn0.gstatic.com/shopping?q=...`), which are more reliable and don't require Apify authentication.

## Relevant Files
Use these files to resolve the chore:

- `src/components/dashboard/competitor-detail/AdCard.tsx` - The main component that displays ad cards in the timeline. Currently uses fallback logic for images but doesn't prioritize variation imageUrl properly.
- `src/components/dashboard/ads/AdDetailDialog.tsx` - The dialog component that shows detailed ad information. Also needs to prioritize variation imageUrl.
- `src/lib/dashboard/apify-transformer.ts` - Transforms Apify data into Ad objects. Currently sets imageUrl from variations but needs to ensure it always uses the first variation's imageUrl for IMAGE and TEXT ads.
- `src/lib/dashboard/types.ts` - Contains the Ad interface and related type definitions. The imageUrl field documentation should be updated to reflect the new behavior.
- `src/components/dashboard/ads/VariationsCarousel.tsx` - Component that displays ad variations in a carousel. Should be checked to ensure it properly displays variation images.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Update the Apify transformer to prioritize variation imageUrl
- Modify the `transformApifyCreativeToAds` function in `src/lib/dashboard/apify-transformer.ts`
- For IMAGE ads: Always use the first variation's imageUrl if available, fallback to previewUrl only if no variation has imageUrl
- For TEXT ads: Use the first variation's imageUrl if available (some text ads have product images)
- For VIDEO ads: Keep existing logic (YouTube thumbnail or previewUrl)
- Update the logic around lines 285-302 to implement this priority
- Ensure the imageUrl is set from `validVariations[0].imageUrl` for IMAGE and TEXT formats when available
- Add logging to track when variation imageUrl is used vs previewUrl

### 2. Update AdCard component to remove unnecessary fallback logic
- Modify `src/components/dashboard/competitor-detail/AdCard.tsx`
- Since the transformer will now provide the correct imageUrl, simplify the fallback logic in the useEffect (lines 27-41)
- Remove the complex fallback to previewUrl since we'll handle this in the transformer
- Keep the fallback for trying alternative variations only as a last resort for broken images
- Update the thumbnailUrl determination logic (line 69) to trust the ad.imageUrl first

### 3. Update AdDetailDialog component image display logic
- Modify `src/components/dashboard/ads/AdDetailDialog.tsx`
- Simplify the fallback logic similar to AdCard
- Trust the ad.imageUrl provided by the transformer
- Remove unnecessary previewUrl fallbacks (lines 121-124)

### 4. Check VariationsCarousel for proper image display
- Review `src/components/dashboard/ads/VariationsCarousel.tsx`
- Ensure each variation displays its own imageUrl properly
- Verify that variations with imageUrl show the image correctly

### 5. Update type documentation
- Update the Ad interface documentation in `src/lib/dashboard/types.ts`
- Clarify that imageUrl is populated from the first variation's imageUrl for IMAGE and TEXT ads
- Document the fallback behavior

### 6. Test with various ad types
- Run the development server
- Navigate to a competitor detail page with IMAGE ads
- Verify IMAGE ads show the direct Google image URLs (not Apify preview URLs)
- Check TEXT ads to ensure they display images when available
- Verify VIDEO ads still show YouTube thumbnails correctly
- Open ad detail dialogs to ensure images display properly there too
- Test with ads that have multiple variations to ensure the variation count badge displays

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start the development server and manually verify ad images display correctly
- `pnpm build` - Ensure the build completes without TypeScript errors
- `pnpm lint` - Run linting to ensure code quality standards are met

## Notes
- The previewUrl from Apify requires authentication and can expire, while the variation imageUrl points directly to Google's CDN which is more reliable
- This change will reduce dependency on Apify's preview system and improve image loading performance
- The variation imageUrl for IMAGE ads typically points to Google's encrypted thumbnail service which has better availability
- TEXT ads may or may not have imageUrl in their variations - we should handle both cases gracefully
- Keep existing YouTube thumbnail logic for VIDEO ads as it works well