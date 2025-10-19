# Chore: Fix Image Display Issues and Filter Missing Headlines in Ads

## Chore Description
This chore addresses two critical issues in the Dominad application:

1. **Image Display Problem**: For certain ads in the scraper logs (specifically IMAGE format ads), the `imageUrl` links are not displaying properly in both the AdCard and AdDetailDialog components. These URLs are from Google's Transparency Center (tpc.googlesyndication.com) which require proper handling.

2. **Missing Headlines**: Some ad variations don't have headlines, which creates a poor user experience with ads showing "Untitled Ad" or empty headlines. These ads should be filtered out during the data transformation process to ensure only complete, meaningful data is displayed.

## Relevant Files
Use these files to resolve the chore:

- `src/lib/dashboard/apify-transformer.ts` - Core transformation logic where image URLs are processed and where we can filter variations with missing headlines
- `src/components/dashboard/competitor-detail/AdCard.tsx` - AdCard component that displays ad previews with images
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Detailed ad view dialog that shows full-size images
- `src/components/dashboard/ads/VariationsCarousel.tsx` - Component that displays ad variations with images
- `src/app/api/scrape-google-ads/route.ts` - API endpoint that processes scraped data
- `logs/img-scraper/scraper-nike-img.json` - Log file containing sample data showing the image URL issues

## Step by Step Tasks

### 1. Analyze and Understand the Image URL Problem
- Read the log file `logs/img-scraper/scraper-nike-img.json` to identify the problematic image URL patterns
- Identify that Google's TPC (Transparency Center) URLs like `https://tpc.googlesyndication.com/simgad/*` and `https://tpc.googlesyndication.com/archive/simgad/*` need proper handling
- Check if these URLs are accessible directly or require special headers/proxy

### 2. Fix Image URL Handling in the Transformer
- Update `src/lib/dashboard/apify-transformer.ts` to properly handle IMAGE format ads:
  - For IMAGE format ads, use the `previewUrl` as the primary image source
  - If a variation has an `imageUrl` field (from logoUri), use it as a fallback
  - Ensure Google TPC URLs are properly preserved and not modified
  - Add logging to track which image URLs are being used

### 3. Filter Out Variations Without Headlines
- In `src/lib/dashboard/apify-transformer.ts`, add filtering logic in the `transformApifyCreative` function:
  - Filter out variations where `headline` is null, undefined, or empty string
  - Log warnings when variations are filtered out for missing headlines
  - Ensure at least one valid variation exists per creative, otherwise skip the entire creative

### 4. Update Image Display Components for Better Error Handling
- In `src/components/dashboard/competitor-detail/AdCard.tsx`:
  - Add proper error handling for Google TPC URLs
  - Implement a fallback mechanism: if image fails to load, try alternative sources
  - Add CORS-friendly image loading with appropriate attributes

- In `src/components/dashboard/ads/AdDetailDialog.tsx`:
  - Ensure image error states are properly handled
  - Add the same fallback mechanism as AdCard

- In `src/components/dashboard/ads/VariationsCarousel.tsx`:
  - Update image display logic to handle Google TPC URLs
  - Ensure proper error handling for variation images

### 5. Add Image URL Validation and Proxy Support
- Create a utility function to validate and potentially proxy Google TPC URLs:
  - Check if URL is from tpc.googlesyndication.com
  - If direct loading fails, implement a server-side proxy through Next.js API route
  - Add proper caching headers to reduce load

### 6. Test with Real Data
- Run the scraper for an advertiser with IMAGE format ads
- Verify that images display correctly in AdCard
- Verify that images display correctly in AdDetailDialog
- Verify that ads without headlines are filtered out
- Check the variations carousel displays images properly

### 7. Add Data Quality Checks
- In `src/app/api/scrape-google-ads/route.ts`, add validation:
  - Log statistics about filtered variations
  - Ensure data quality before saving to database
  - Add metrics for successful vs failed image URLs

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start the development server and verify the application runs without errors
- Navigate to `/dashboard/competitors` and trigger a Google Ads scrape for an advertiser with IMAGE ads
- Verify that scraped IMAGE format ads display their images correctly in the AdCard components
- Click on an IMAGE ad to open AdDetailDialog and verify the image displays correctly
- Check that no ads with missing headlines appear in the UI
- Open browser DevTools Network tab and verify no 404 errors for image URLs
- Check browser console for any image loading errors or CORS issues
- Review application logs to ensure proper filtering and transformation is happening

## Notes
- Google's Transparency Center URLs (tpc.googlesyndication.com) may have CORS restrictions that prevent direct loading in the browser
- Consider implementing a Next.js API route to proxy these images if direct loading fails
- The variation filtering should be done at the transformation level to ensure bad data never enters the database
- Image URLs from Google TPC are typically stable but may expire after some time, so consider caching them locally
- Some variations might have `logoUri` (base64 data) instead of external URLs - ensure both are handled properly
- Monitor the filtered variations count to ensure we're not losing too much data