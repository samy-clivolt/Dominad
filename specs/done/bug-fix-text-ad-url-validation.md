# Bug: Text Ad Analysis URL Validation Error

## Bug Description
The `/api/analyze-text-ad` endpoint is returning a 400 validation error when attempting to analyze text ads. The error occurs because the `landingPageUrl` field is being validated as a URL with the `.url()` Zod validator, but the actual data being sent contains URLs without protocols (e.g., "www.nike.com/shop/sb-shoes" instead of "https://www.nike.com/shop/sb-shoes"). This prevents text ad analysis from working properly.

## Problem Statement
The validation schema for the text ad analysis API requires landing page URLs to be fully formed URLs with protocols, but the data coming from the Apify scraper and stored in the database contains URLs without protocols. This mismatch causes validation to fail and prevents text ad analysis from being performed.

## Solution Statement
We need to handle URLs without protocols gracefully by either:
1. Making the URL validation more lenient to accept URLs without protocols
2. Automatically adding the protocol when missing before validation
3. Using a custom validator that accepts both formats

The best approach is to use a custom validator that accepts URLs with or without protocols and normalizes them by adding "https://" when missing.

## Steps to Reproduce
1. Open the Dominad dashboard
2. Navigate to a competitor's detail page
3. Click on a text ad to open the AdDetailDialog
4. Click the "Analyze Ad" button for a text ad
5. Observe the 400 validation error in the network tab

## Root Cause Analysis
The root cause is a mismatch between the data format provided by Apify (URLs without protocols) and the strict URL validation in the API endpoint. The Apify scraper returns `clickUrl` values like "www.nike.com" or "nike.com" without the protocol prefix. When this data is passed to the analyze-text-ad endpoint as `landingPageUrl`, the Zod `.url()` validator rejects it because it expects a fully qualified URL with a protocol.

## Relevant Files
Use these files to fix the bug:

- `src/app/api/analyze-text-ad/route.ts` - The API endpoint with the validation schema that needs to be updated
- `src/components/dashboard/ads/AdDetailDialog.tsx` - The component that calls the API and could normalize URLs before sending

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Update the Text Ad Analysis API Validation Schema
- Open `src/app/api/analyze-text-ad/route.ts`
- Replace the current `landingPageUrl` validation on line 22
- Change from: `landingPageUrl: z.string().url().optional()`
- Change to: `landingPageUrl: z.string().transform((val) => {
    if (!val) return undefined;
    // If the URL doesn't start with http:// or https://, add https://
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
      return `https://${val}`;
    }
    return val;
  }).pipe(z.string().url()).optional()`
- This transformer will automatically add "https://" to URLs that are missing a protocol before validation

### 2. Test the Fix Locally
- Start the development server with `pnpm dev`
- Open the dashboard and navigate to a competitor with text ads
- Open a text ad detail dialog
- Click the "Analyze Ad" button
- Verify that the analysis completes successfully without validation errors
- Check that the analysis results are displayed properly

### 3. Add Defensive URL Normalization in AdDetailDialog (Optional Enhancement)
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Find the `analyzeTextAd` function (around line 240-270)
- Before sending the request, normalize the URL:
  ```typescript
  const normalizedLandingPageUrl = ad.clickThroughUrl && !ad.clickThroughUrl.startsWith('http')
    ? `https://${ad.clickThroughUrl}`
    : ad.clickThroughUrl;
  ```
- Update the POST body to use `normalizedLandingPageUrl` instead of `ad.clickThroughUrl`
- This provides client-side normalization as an additional safety measure

### 4. Verify Other Analysis Endpoints Don't Have Similar Issues
- Check `src/app/api/analyze-landing-page/route.ts` for similar URL validation
- Check `src/app/api/analyze-image-ad/route.ts` if it exists
- Apply the same URL normalization pattern if needed

### 5. Test Edge Cases
- Test with various URL formats:
  - "www.example.com"
  - "example.com"
  - "https://www.example.com"
  - "http://example.com"
  - "subdomain.example.com/path"
- Ensure all formats are handled correctly

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm dev` - Start the development server
- `pnpm build` - Ensure the build completes without TypeScript errors
- `pnpm lint` - Run linting to ensure code quality
- Manual test: Open a text ad and click "Analyze Ad" - should complete successfully
- Manual test: Check browser console for no errors
- Manual test: Verify analysis results are displayed in the UI
- Manual test: Test with multiple text ads with different URL formats

## Notes
- The URL normalization approach using Zod's `.transform()` and `.pipe()` is clean and centralized in the validation layer
- Adding "https://" as the default protocol is safe since most modern websites support HTTPS
- The optional client-side normalization provides defense in depth
- This fix maintains backward compatibility with existing data while handling the URL format variations from Apify
- Consider applying similar URL normalization to other endpoints that accept URLs to prevent similar issues