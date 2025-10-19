# Chore: Fix TypeError in apify-transformer.ts and Update AdCard to Display PreviewUrl

## Chore Description
This chore addresses two critical issues in the Google Ads scraping functionality:

1. **BUG FIX - TypeError in extractPrimaryPlatform function**: The function at `src/lib/dashboard/apify-transformer.ts:87` throws "Cannot read properties of undefined (reading 'forEach')" because it attempts to iterate over `regionStat.surfaceServingStats` without checking if it exists. This causes 4 out of 10 creatives to fail during transformation, resulting in only 8 ads being displayed instead of 10. The fix requires adding null/undefined checks before iterating on `surfaceServingStats`.

2. **FEATURE UPDATE - Display previewUrl instead of logoUri in AdCard**: The AdCard component currently displays `logoUri` (a base64-encoded logo image) via the `imageUrl` field. However, `previewUrl` provides a complete ad creative preview from Apify, which is more useful for users. This requires updating the data mapping in `apify-transformer.ts` to map `previewUrl → imageUrl` instead of `logoUri → imageUrl`, and ensuring AdCard properly renders these preview images.

**Expected Outcomes:**
- All 10 creatives transform successfully without errors
- Ad cards display full preview images instead of just logos
- Graceful handling of missing `surfaceServingStats`, `previewUrl`, or `logoUri` fields
- No regressions in existing functionality

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Read/Modify

- **`src/lib/dashboard/apify-transformer.ts`** (line 1-216)
  - Contains `extractPrimaryPlatform` function with the TypeError bug (line 82-107)
  - Contains `transformApifyCreativeToAds` function that maps `logoUri → imageUrl` (line 168)
  - Needs defensive null/undefined checks on `surfaceServingStats` before forEach
  - Needs update to map `previewUrl → imageUrl` instead of `logoUri → imageUrl`
  - Needs graceful fallback when `previewUrl` is missing or null

- **`src/components/dashboard/competitor-detail/AdCard.tsx`** (line 1-71)
  - Currently renders `ad.imageUrl` which contains base64 logo data (line 24-32)
  - Will now receive full preview image URLs from Apify
  - Already has image error handling with `imageError` state (line 16, 30)
  - Should continue to work without changes if transformer is updated correctly
  - May need verification that preview URLs render properly

- **`src/lib/dashboard/types.ts`** (line 105-123)
  - Contains `Ad` interface definition with `imageUrl` and `previewUrl` fields
  - Already has both fields defined (line 111, 119)
  - No changes needed, but confirms structure supports both fields

### New Files

None. This chore only requires modifications to existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Fix TypeError in extractPrimaryPlatform Function

- Open `src/lib/dashboard/apify-transformer.ts` and locate the `extractPrimaryPlatform` function (line 82-107)
- Identify the problematic line where `regionStat.surfaceServingStats.forEach` is called without null checks (line 87)
- Add defensive null/undefined check before the forEach call:
  ```typescript
  regionStats.forEach((regionStat) => {
    // Add check: only process if surfaceServingStats exists and is an array
    if (regionStat.surfaceServingStats && Array.isArray(regionStat.surfaceServingStats)) {
      regionStat.surfaceServingStats.forEach((surface) => {
        const avg =
          (surface.impressions.lowerBound + surface.impressions.upperBound) / 2;
        platformImpressions[surface.surfaceName] =
          (platformImpressions[surface.surfaceName] || 0) + avg;
      });
    }
  });
  ```
- Update the ApifyRegionStat interface (line 30-37) to make `surfaceServingStats` optional:
  ```typescript
  interface ApifyRegionStat {
    regionCode: string;
    regionName: string;
    firstShown: string;
    lastShown: string;
    impressions: ApifyImpressions;
    surfaceServingStats?: ApifySurfaceServingStat[]; // Make optional
  }
  ```
- Save the file

### Step 2: Update AdCard Image Mapping from logoUri to previewUrl

- In `src/lib/dashboard/apify-transformer.ts`, locate the `transformApifyCreativeToAds` function (line 139-181)
- Find the line that maps `variation.logoUri` to `imageUrl` (line 168)
- Replace `imageUrl: variation.logoUri` with `imageUrl: creative.previewUrl`
- Add fallback logic in case `previewUrl` is missing or null:
  ```typescript
  imageUrl: creative.previewUrl || variation.logoUri || undefined,
  ```
- This ensures:
  - Primary: Use `previewUrl` (full ad preview from Apify)
  - Fallback 1: Use `logoUri` (base64 logo) if previewUrl is missing
  - Fallback 2: Use `undefined` if both are missing (triggers AdCard placeholder)
- Verify the `previewUrl` field is correctly preserved in the Ad object at line 176 (should already exist)
- Save the file

### Step 3: Update ApifyVariation Interface Documentation

- In `src/lib/dashboard/apify-transformer.ts`, locate the `ApifyVariation` interface (line 42-47)
- Update the JSDoc comment for `logoUri` to clarify it's now a fallback:
  ```typescript
  /**
   * Ad variation with different copy and creative elements
   */
  interface ApifyVariation {
    clickUrl: string; // Landing page URL
    description: string; // Ad description text
    logoUri: string; // Base64-encoded PNG data URI (fallback if previewUrl unavailable)
    headline: string; // Ad headline text
  }
  ```
- Update the main documentation block at the top of the file (line 1-6) to mention the mapping priority:
  ```typescript
  /**
   * Apify Data Transformer
   *
   * Transforms data from the Apify Google Ads scraper API into the internal Ad format.
   * Handles variations, platform extraction, impressions calculation, and preview images.
   * Prioritizes previewUrl (full ad preview) over logoUri (base64 logo) for imageUrl mapping.
   */
  ```
- Save the file

### Step 4: Verify AdCard Component Handles Preview URLs

- Open `src/components/dashboard/competitor-detail/AdCard.tsx`
- Review the image rendering logic (line 24-32) to ensure it correctly handles:
  - Regular URLs (previewUrl from Apify)
  - Base64 data URIs (logoUri fallback)
  - Error state with fallback to placeholder (line 30, 34-40)
- The existing implementation should already support this, but verify:
  - `<img src={ad.imageUrl}>` works with both HTTP URLs and data URIs
  - `onError` handler sets `imageError` state to show placeholder (line 30)
  - Placeholder displays when `imageUrl` is undefined or image fails to load (line 33-40)
- No code changes should be needed if current implementation is correct
- If issues are found, add additional error handling or logging

### Step 5: Add Error Logging for Debugging

- In `src/lib/dashboard/apify-transformer.ts`, enhance error logging in `transformApifyResponseToAds` function (line 194-215)
- Update the error logging to include more context about what caused the failure:
  ```typescript
  apifyItems.forEach((creative) => {
    try {
      const ads = transformApifyCreativeToAds(creative, competitorId);
      allAds.push(...ads);
    } catch (error) {
      console.error(
        `Error transforming creative ${creative.creativeId}:`,
        {
          creativeName: creative.advertiserName,
          format: creative.format,
          variationCount: creative.variations?.length || 0,
          regionCount: creative.regionStats?.length || 0,
          error: error instanceof Error ? error.message : error,
        }
      );
      // Continue processing other creatives even if one fails
    }
  });
  ```
- Add specific logging in `extractPrimaryPlatform` when surfaceServingStats is missing:
  ```typescript
  regionStats.forEach((regionStat) => {
    if (!regionStat.surfaceServingStats || !Array.isArray(regionStat.surfaceServingStats)) {
      console.warn(
        `Missing or invalid surfaceServingStats for region ${regionStat.regionCode}`,
        { regionName: regionStat.regionName }
      );
      return; // Skip this region
    }

    regionStat.surfaceServingStats.forEach((surface) => {
      // existing logic...
    });
  });
  ```
- Save the file

### Step 6: Add Defensive Checks to Helper Functions

- In `src/lib/dashboard/apify-transformer.ts`, review `findEarliestDate` and `findLatestDate` functions (line 112-129)
- Add null checks for date fields in case they're missing:
  ```typescript
  const findEarliestDate = (regionStats: ApifyRegionStat[]): string => {
    if (regionStats.length === 0) return new Date().toISOString();

    const dates = regionStats
      .map((stat) => stat.firstShown ? new Date(stat.firstShown).getTime() : null)
      .filter((date): date is number => date !== null);

    if (dates.length === 0) return new Date().toISOString();

    const earliest = Math.min(...dates);
    return new Date(earliest).toISOString();
  };

  const findLatestDate = (regionStats: ApifyRegionStat[]): string => {
    if (regionStats.length === 0) return new Date().toISOString();

    const dates = regionStats
      .map((stat) => stat.lastShown ? new Date(stat.lastShown).getTime() : null)
      .filter((date): date is number => date !== null);

    if (dates.length === 0) return new Date().toISOString();

    const latest = Math.max(...dates);
    return new Date(latest).toISOString();
  };
  ```
- This ensures graceful handling when date fields are missing from the API response
- Save the file

### Step 7: Update Interface Type Safety

- In `src/lib/dashboard/apify-transformer.ts`, update the `ApifyRegionStat` interface to make more fields optional for safety:
  ```typescript
  interface ApifyRegionStat {
    regionCode: string; // Required
    regionName: string; // Required
    firstShown?: string; // Optional - may be missing
    lastShown?: string; // Optional - may be missing
    impressions: ApifyImpressions; // Required
    surfaceServingStats?: ApifySurfaceServingStat[]; // Optional - THIS IS THE KEY FIX
  }
  ```
- Update `ApifyVariation` to make `logoUri` optional since we're prioritizing `previewUrl`:
  ```typescript
  interface ApifyVariation {
    clickUrl: string;
    description: string;
    logoUri?: string; // Optional - fallback if previewUrl unavailable
    headline: string;
  }
  ```
- Update `transformApifyCreativeToAds` to handle missing variation fields:
  ```typescript
  return creative.variations.map((variation, index) => ({
    id: `${creative.creativeId}-v${index}`,
    competitorId,
    title: variation.headline || 'Untitled Ad',
    description: variation.description || '',
    platform: platform as 'Google Search' | 'Google Display' | 'YouTube' | 'Facebook' | 'Instagram' | 'LinkedIn',
    imageUrl: creative.previewUrl || variation.logoUri || undefined,
    // ... rest of fields
  }));
  ```
- Save the file

### Step 8: Test the Fixes Manually

- Start the development server: `pnpm run dev`
- Navigate to a competitor detail page with Google Advertiser ID
- Click "Scrape Google Ads" button
- Configure scraping parameters and submit
- Observe the console for:
  - NO TypeError about "Cannot read properties of undefined (reading 'forEach')"
  - Warning logs for any missing surfaceServingStats (expected for some creatives)
  - Successful transformation of all 10 creatives
- Verify in the AdTimeline:
  - All 10 ads display (not just 8)
  - Ad cards show full preview images (not just small logos)
  - Fallback to logo or placeholder when preview is missing
  - No broken images or error states
- Test edge cases:
  - Ads with missing previewUrl (should fall back to logoUri)
  - Ads with missing logoUri (should show placeholder)
  - Ads with missing surfaceServingStats (should still transform)
- Document any issues found

### Step 9: Run Validation Commands

- Execute all validation commands to ensure the chore is complete with zero regressions

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Run ESLint to check for code quality issues and ensure no linting errors
- `pnpm run build` - Build the Next.js application to verify TypeScript compilation and ensure no build errors
- Manual testing of the Google Ads scraping flow in development mode (`pnpm run dev`) as described in Step 8

## Notes

### Root Cause Analysis

The TypeError occurs because the Apify Google Ads scraper API response is inconsistent across creatives. Some `ApifyCreative` objects have `regionStats` entries where `surfaceServingStats` is undefined or null. This happens when:
- A creative was shown in a region but platform-specific data is unavailable
- The ad only appeared on one platform and surfaceServingStats wasn't populated
- Data collection for that region was incomplete

Without null checks, `regionStat.surfaceServingStats.forEach(...)` throws a TypeError, causing the entire creative transformation to fail and be caught in the error handler. This results in 4 creatives being skipped, showing only 8/10 ads.

### Why PreviewUrl is Better Than LogoUri

1. **PreviewUrl** shows the complete ad creative as users would see it on Google (full ad preview)
2. **LogoUri** only shows the advertiser's logo as a small base64-encoded PNG
3. For competitive intelligence, seeing the full ad creative is far more valuable than just the logo
4. PreviewUrl provides context: headline, description, visuals, call-to-action, etc.
5. LogoUri is limited to brand identification only

### Graceful Degradation Strategy

The fix implements a fallback chain for robustness:
1. **First choice**: Use `previewUrl` (full ad preview)
2. **Second choice**: Use `logoUri` (base64 logo) if previewUrl is missing
3. **Third choice**: Use `undefined` to trigger AdCard's placeholder rendering

This ensures ads always display even when Apify data is incomplete.

### TypeScript Safety Improvements

By making fields optional in the interfaces (`surfaceServingStats?`, `logoUri?`, `firstShown?`, `lastShown?`), we:
- Accurately represent the actual API response structure
- Force developers to handle missing data explicitly
- Prevent future TypeErrors from similar null reference issues
- Make the code more resilient to API changes

### Testing Checklist

After implementing the fixes, verify:
- ✅ All 10 creatives transform successfully (no errors in console)
- ✅ Ad cards display full preview images
- ✅ Fallback to logo works when previewUrl is missing
- ✅ Fallback to placeholder works when both previewUrl and logoUri are missing
- ✅ No regressions in existing AdCard rendering
- ✅ TypeScript compilation succeeds with no errors
- ✅ ESLint passes with no warnings
- ✅ Application builds successfully

### Performance Considerations

These changes have minimal performance impact:
- Adding null checks is negligible overhead
- Using previewUrl (external URL) instead of logoUri (base64 data URI) may actually improve performance:
  - Smaller HTML payload (URLs vs base64 strings)
  - Browser can cache preview images
  - Lazy loading works better with external URLs

### Future Enhancements

Consider adding in future iterations:
- Retry logic for failed image loads
- Image size validation before rendering
- Lazy loading for preview images
- Thumbnail generation for faster loading
- Caching mechanism for preview URLs
