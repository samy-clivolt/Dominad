# Chore: Display Images in Media Section for Text and Image Ads

## Chore Description
Currently in the `AdDetailDialog` component, images for text ads and image ads are displayed in the "Ad Variations" carousel section using the `displayImageUrl` logic with proxy support. The user wants these images to also be displayed in the "Media" section (where videos are shown for video ads) to allow viewing the images in a larger format. The Media section currently only shows content for video ads, displaying "Video not available" for non-video ads even when images are available.

The goal is to modify the Media section to display the ad's image (with proper proxy handling) for both text ads and image ads, similar to how it displays videos for video ads. This will provide a better viewing experience by showing the image in a larger format in the dedicated Media section.

## Relevant Files
Use these files to resolve the chore:

- `src/components/dashboard/ads/AdDetailDialog.tsx` - The main dialog component that needs modification. Contains the Media section (lines 395-489) that currently only handles video ads but needs to be updated to show images for text/image ads.

- `src/components/dashboard/ads/VariationsCarousel.tsx` - Reference implementation showing how images are currently displayed with proxy support for text and image ads. This component already has the working logic for displaying images with proxy URLs.

- `src/lib/dashboard/image-proxy-utils.ts` - Utility functions for generating proxy URLs and checking if URLs need proxying. Already imported in AdDetailDialog and used in the current image display logic.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Analyze Current Media Section Implementation
- Review the Media section in `AdDetailDialog.tsx` (lines 395-489)
- Understand that it currently has two branches: one for video ads (isVideo) and one for non-video ads
- Note that the non-video branch already has image display logic with proxy support (lines 440-487)
- Identify that the issue is the condition `hasMedia` (line 396) which checks for `!!ad.imageUrl`

### 2. Fix the hasMedia Condition
- Modify the `hasMedia` variable calculation to properly detect when media is available for all ad types
- For video ads: Check for videoUrl or imageUrl
- For text/image ads: Check for imageUrl from the ad or from variations
- Update line 236 in AdDetailDialog.tsx to include variation images:
  ```typescript
  const hasMedia = isVideo ? (!!ad.videoUrl || !!ad.imageUrl) : (!!ad.imageUrl || ad.variations?.some(v => v.imageUrl || v.logoUri));
  ```

### 3. Update Media Section Display Logic
- The existing image display logic (lines 440-487) already handles proxy URLs correctly
- Ensure the Media section shows for text and image ads when they have images
- The current implementation already has proper proxy handling with `shouldProxyUrl` and `generateProxyUrl`
- Verify the fallback logic works when primary image fails to load

### 4. Test Edge Cases
- Ensure the Media section displays correctly for:
  - Video ads with videos (YouTube embeds)
  - Video ads without videos but with images (fallback to image display)
  - Image ads with images (proxied if needed)
  - Text ads with images (proxied if needed)
  - Text/Image ads without images (show "Image not available")
  - Ads where the primary image fails but variations have images (fallback mechanism)

### 5. Verify Proxy Functionality
- Confirm that images from restricted domains (tpc.googlesyndication.com, api.apify.com) are properly proxied
- Ensure no double-proxying occurs (check for /api/proxy-image prefix)
- Test image loading with CORS-restricted URLs

### 6. Run Validation Commands
- Start the development server and test the UI
- Open various ad types in the detail dialog
- Verify images appear in the Media section for text and image ads
- Check console for any errors or warnings
- Ensure no regression in video ad display

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start the development server
- Navigate to `/dashboard/competitors` and select a competitor with various ad types
- Open detail dialogs for different ad types (text, image, video)
- Verify Media section displays images for text/image ads
- Check browser console for any errors during image loading
- Test with ads that have CORS-restricted images to verify proxy is working
- `pnpm build` - Ensure the build completes without TypeScript errors
- `pnpm lint` - Ensure no linting errors are introduced

## Notes
- The Media section already has all the necessary logic for displaying images with proxy support (lines 440-487 in AdDetailDialog.tsx)
- The main issue is that the `hasMedia` condition is preventing the Media section from showing for non-video ads that have images
- The VariationsCarousel component provides a reference implementation for how images should be displayed with proxy support
- Image proxy is only needed for specific domains (tpc.googlesyndication.com and api.apify.com) to bypass CORS restrictions
- The fallback mechanism using variation images is already implemented and just needs the condition fixed to work properly