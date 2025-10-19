# Chore: Integrate Apify Google Ads Scraper API

## Chore Description
Integrate the Apify Google Ads scraper API (actor: N8vqwV9wL9wpIsLDz) into the competitor detail page to allow users to scrape Google Ads data for a specific competitor and display the results in the existing AdTimeline component. This integration will include:

1. A "Scrape Google Ads" button on the competitor detail page
2. A configuration dialog with date range picker, region selector, and results limit input
3. A Next.js API route to interact with the Apify API
4. Data transformation utilities to convert Apify output to the Ad type format
5. Display scraped ads in the existing AdTimeline component with loading and error states

The implementation will use the competitor's googleAdvertiserId to fetch ads from Google's Ad Transparency Center via Apify, transform the data to match our Ad interface, and temporarily store results in React state (with structure ready for future database integration).

**Important**: This integration is configured to scrape **YouTube video ads only**.
The scraper filters results to include only advertisements with:
- Format: VIDEO
- Platform: YouTube

Text ads and display ads from Google Search are excluded from the results.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Read/Modify

- **`src/app/dashboard/competitors/[id]/page.tsx`** (line 1-80)
  - Main competitor detail page that needs the "Scrape Google Ads" button
  - Currently displays AdTimeline with static data
  - Need to add state management for scraped ads and dialog control

- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** (line 1-246)
  - Existing component that displays ads in a timeline with filtering and pagination
  - Already accepts an `ads` prop of type `Ad[]`
  - Will be used to display both static and scraped ads

- **`src/components/dashboard/competitor-detail/AdCard.tsx`** (line 1-66)
  - Card component for individual ad display
  - Needs update to handle base64 image data URIs (logoUri from Apify)
  - Currently has placeholder for imageUrl rendering

- **`src/lib/dashboard/types.ts`** (line 1-160)
  - Contains the `Ad` interface definition (line 105-118)
  - Contains `Competitor` interface with googleAdvertiserId field
  - May need extension for Apify-specific metadata

- **`src/components/dashboard/WorkflowTriggerDialog.tsx`** (line 1-284)
  - Reference example for dialog implementation pattern
  - Shows best practices for form validation, loading states, and dialog structure
  - Uses react-hook-form with Zod validation

- **`ai_docs/google-ads-scraper.md`** (line 1-500+)
  - Complete API documentation for Apify Google Ads scraper
  - Contains input/output format specifications
  - Shows field mappings and data structures

- **`.env.example`** (line 1-6)
  - Environment variables template
  - Need to add APIFY_API_TOKEN variable

- **`package.json`** (line 1-76)
  - Dependencies list to verify available packages
  - Check if Apify client library is needed (apify-client)

### New Files

- **`src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx`**
  - New dialog component for scraping configuration
  - Will include date pickers, region selector, and results limit input
  - Form validation with Zod and react-hook-form

- **`src/app/api/scrape-google-ads/route.ts`**
  - Next.js API route to call Apify API
  - Handles authentication with APIFY_API_TOKEN
  - Accepts: googleAdvertiserId, startDate, endDate, region, resultsLimit
  - Returns: Transformed Ad[] array

- **`src/lib/dashboard/apify-transformer.ts`**
  - Utility functions to transform Apify output to Ad type
  - Handles variations mapping (multiple ads per creative)
  - Extracts platform from surfaceServingStats
  - Processes base64 image data URIs

- **`src/lib/dashboard/constants.ts`** (may need extension)
  - Add region/country code mappings (FR, BE, DE, etc.)
  - Add preset date range options if needed

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Install Dependencies and Update Environment Configuration

- Install the Apify client library: `pnpm add apify-client`
- Add `APIFY_API_TOKEN=` to `.env.example` file
- Create or update `.env.local` with actual APIFY_API_TOKEN value for development
- Verify environment variable is properly loaded in Next.js

### Step 2: Create Apify Data Transformer Utility

- Create `src/lib/dashboard/apify-transformer.ts`
- Define TypeScript interfaces for Apify response structure:
  - `ApifyCreative` interface matching the output format from ai_docs/google-ads-scraper.md
  - `ApifyVariation` interface for variation structure
  - `ApifyRegionStat` interface for region statistics
  - `ApifySurfaceServingStat` interface for platform serving stats
- Implement `transformApifyCreativeToAds(creative: ApifyCreative, competitorId: string): Ad[]` function:
  - Handle multiple variations (create one Ad per variation or group intelligently)
  - Map creativeId → id
  - Map variations[].headline → title
  - Map variations[].description → description
  - Map variations[].logoUri → imageUrl (keep base64 data URI as-is)
  - Map variations[].clickUrl → clickThroughUrl (add to Ad type if missing)
  - Map format (TEXT/VIDEO) → adType
  - Extract platform from regionStats[].surfaceServingStats[].surfaceName
  - Map lastShown → detectedDate, firstSeenDate, lastSeenDate
  - Calculate total impressions from regionStats
  - Default status to "Active"
  - Store previewUrl in a metadata field
- Implement `transformApifyResponseToAds(apifyItems: ApifyCreative[], competitorId: string): Ad[]` function:
  - Iterate through all Apify items
  - Transform each creative using the above function
  - Flatten arrays and deduplicate if necessary
- Add comprehensive error handling and logging

### Step 3: Extend Type Definitions

- Update `src/lib/dashboard/types.ts`:
  - Add optional `clickThroughUrl?: string` to Ad interface (line 118)
  - Add optional `previewUrl?: string` to Ad interface
  - Add optional `impressionsLowerBound?: number` to Ad interface
  - Add optional `impressionsUpperBound?: number` to Ad interface
  - Add optional `regions?: string[]` to Ad interface
  - Create new `ScrapeGoogleAdsRequest` interface:
    ```typescript
    export interface ScrapeGoogleAdsRequest {
      googleAdvertiserId: string;
      startDate?: string; // YYYY-MM-DD format
      endDate?: string; // YYYY-MM-DD format
      region?: string; // ISO country code
      resultsLimit?: number;
    }
    ```
  - Create new `ScrapeGoogleAdsResponse` interface:
    ```typescript
    export interface ScrapeGoogleAdsResponse {
      success: boolean;
      ads: Ad[];
      totalCount: number;
      errorMessage?: string;
    }
    ```

### Step 4: Update AdCard Component for Base64 Images

- Modify `src/components/dashboard/competitor-detail/AdCard.tsx`:
  - Update the imageUrl rendering logic (line 22-26) to handle both regular URLs and base64 data URIs
  - Change the placeholder div to render actual images when imageUrl is provided:
    ```tsx
    {ad.imageUrl ? (
      <div className="aspect-video bg-muted rounded-t-lg overflow-hidden relative">
        <img
          src={ad.imageUrl}
          alt={ad.title}
          className="w-full h-full object-contain"
        />
      </div>
    ) : (
      // existing placeholder logic
    )}
    ```
  - Add error handling for broken/invalid images with fallback to placeholder
  - Add loading state for images if needed

### Step 5: Create Google Ads Scrape Dialog Component

- Create `src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx`
- Import required dependencies:
  - React, useState, useForm from react-hook-form
  - zodResolver from @hookform/resolvers/zod
  - Dialog components from @/components/ui/dialog
  - Form components from @/components/ui/form
  - Input, Button, Select from UI components
  - Loader2 icon from lucide-react
- Define Zod validation schema:
  ```typescript
  const formSchema = z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    region: z.string().default('FR'),
    resultsLimit: z.coerce.number().min(1).max(100).default(10),
  });
  ```
- Create component interface:
  ```typescript
  interface GoogleAdsScrapeDialogProps {
    competitor: Competitor | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onScrapeComplete: (ads: Ad[]) => void;
  }
  ```
- Implement dialog UI with:
  - Dialog header with title "Scrape Google Ads" and description
  - Date pickers for start and end dates (use HTML5 date input type)
  - Region select dropdown with common options (FR, BE, DE, ES, UK, US, etc.)
  - Results limit number input (default: 10, min: 1, max: 100)
  - Loading state with Loader2 spinner during scraping
  - Error state display for API failures
  - Cancel and "Start Scraping" buttons
- Implement form submission handler:
  - Call POST to `/api/scrape-google-ads` with form data + googleAdvertiserId
  - Handle loading state during API call
  - Handle errors with toast or inline error message
  - On success, call onScrapeComplete with transformed ads
  - Close dialog on success
- Add comprehensive logging for debugging

### Step 6: Create Next.js API Route for Apify Integration

- Create `src/app/api/scrape-google-ads/route.ts`
- Import ApifyClient from apify-client
- Implement POST handler:
  ```typescript
  export async function POST(request: Request) {
    // Parse request body
    // Validate required fields
    // Initialize ApifyClient with APIFY_API_TOKEN
    // Build Apify actor input
    // Call actor and wait for completion
    // Fetch results from dataset
    // Transform to Ad[] format
    // Return JSON response
  }
  ```
- Build Apify input object:
  - Construct startUrls with googleAdvertiserId, region, and date parameters
  - Use format: `https://adstransparency.google.com/advertiser/{googleAdvertiserId}?region={region}&start-date={startDate}&end-date={endDate}`
  - Set shouldDownloadAssets: false (to avoid excessive data)
  - Set shouldDownloadPreviews: true (to ensure previewUrl is populated)
  - Set ocr: false (to avoid slow processing)
  - Set resultsLimit from request
  - Configure proxy: `{ useApifyProxy: true }`
- Error handling:
  - Handle missing APIFY_API_TOKEN with 500 error
  - Handle Apify API failures with proper error messages
  - Handle timeout scenarios (set timeout to 5 minutes)
  - Validate request body with Zod
- Security:
  - Validate googleAdvertiserId format
  - Sanitize inputs to prevent injection
  - Rate limiting consideration (future enhancement)
- Import and use the transformer utility to convert Apify response to Ad[]
- Return JSON with `{ success: true, ads: Ad[], totalCount: number }` or error response

### Step 7: Update Competitor Detail Page with Scraping Feature

- Modify `src/app/dashboard/competitors/[id]/page.tsx`:
  - Change from server component to client component (add 'use client' directive)
  - Import useState, useEffect from React
  - Import GoogleAdsScrapeDialog component
  - Add state management:
    ```typescript
    const [scrapedAds, setScrapedAds] = useState<Ad[]>([]);
    const [scrapeDialogOpen, setScrapeDialogOpen] = useState(false);
    const [allAds, setAllAds] = useState<Ad[]>(ads); // merge static + scraped
    ```
  - Add "Scrape Google Ads" button near the CompetitorHeader:
    ```tsx
    <div className="flex items-center justify-between">
      <CompetitorHeader competitor={competitor} />
      <Button onClick={() => setScrapeDialogOpen(true)}>
        <Download className="mr-2 h-4 w-4" />
        Scrape Google Ads
      </Button>
    </div>
    ```
  - Add GoogleAdsScrapeDialog component before the closing div:
    ```tsx
    <GoogleAdsScrapeDialog
      competitor={competitor}
      open={scrapeDialogOpen}
      onOpenChange={setScrapeDialogOpen}
      onScrapeComplete={(ads) => {
        setScrapedAds(ads);
        setAllAds([...ads, ...staticAds]); // Merge scraped and static
      }}
    />
    ```
  - Update AdTimeline to use `allAds` instead of `ads`
  - Add visual indicator (badge/label) to distinguish scraped vs static ads
- Handle page load:
  - Keep initial data from server-side functions
  - Merge with scraped ads when available
- Add toast notifications for scraping success/failure (import from sonner)

### Step 8: Add Region Constants and Helpers

- Update or create `src/lib/dashboard/constants.ts`:
  - Add region options array:
    ```typescript
    export const AVAILABLE_REGIONS = [
      { code: 'FR', name: 'France' },
      { code: 'BE', name: 'Belgium' },
      { code: 'DE', name: 'Germany' },
      { code: 'ES', name: 'Spain' },
      { code: 'GB', name: 'United Kingdom' },
      { code: 'US', name: 'United States' },
      { code: 'IT', name: 'Italy' },
      { code: 'NL', name: 'Netherlands' },
      // Add more as needed
    ];
    ```
  - Add preset date ranges if needed (Last 7 days, Last 30 days, etc.)

### Step 9: Implement Error Handling and Loading States

- In GoogleAdsScrapeDialog:
  - Add error state: `const [error, setError] = useState<string | null>(null)`
  - Display error message in dialog if API call fails
  - Add retry mechanism or helpful error messages
- In API route:
  - Return structured error responses with HTTP status codes
  - Log errors for debugging with context
- In competitor detail page:
  - Show loading indicator while scraping is in progress
  - Show success toast when scraping completes
  - Show error toast when scraping fails
  - Disable scrape button while scraping is in progress

### Step 10: Add Comprehensive Documentation and Comments

- Add JSDoc comments to all new functions and components
- Document the data transformation logic clearly
- Add inline comments for complex mapping logic
- Update component prop interfaces with detailed descriptions
- Add usage examples in component documentation

### Step 11: Manual Testing

- Test the complete flow:
  1. Navigate to competitor detail page
  2. Click "Scrape Google Ads" button
  3. Configure scraping parameters (date range, region, limit)
  4. Submit and verify loading state
  5. Verify scraped ads appear in AdTimeline
  6. Test filtering and pagination with scraped ads
  7. Verify images (base64 data URIs) render correctly
  8. Test error scenarios (invalid advertiser ID, API failure, network timeout)
  9. Test edge cases (no results, max results, invalid date ranges)
- Test with multiple competitors and different regions
- Verify console for any errors or warnings
- Test responsive design on mobile and tablet
- Verify accessibility (keyboard navigation, screen reader support)

### Step 12: Run Validation Commands

- Execute all validation commands to ensure no regressions

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm run lint` - Run ESLint to check for code quality issues and ensure no linting errors
- `pnpm run build` - Build the Next.js application to verify TypeScript compilation and ensure no build errors
- Manual testing of the scraping flow in development mode (`pnpm run dev`)

## Notes

### Important Implementation Details

1. **Variations Handling**: Each Apify creative can have multiple variations (different headlines, descriptions, logos). The transformer should create one Ad object per variation to show all ad variants in the timeline.

2. **Platform Extraction**: The `surfaceServingStats` array contains platform information. A creative may appear on multiple platforms (Google Search, YouTube). We should either:
   - Create one Ad per platform, OR
   - Pick the platform with highest impressions as primary

3. **Image Handling**: The `logoUri` field contains base64-encoded PNG data URIs (format: `data:image/png;base64,...`). These can be rendered directly in `<img>` tags without additional processing.

4. **Date Formatting**: Apify uses ISO date strings. Ensure consistent date formatting across the application when mapping to Ad interface.

5. **Impressions**: Apify provides impression ranges (lowerBound, upperBound) rather than exact numbers. Store both values and display as a range in the UI if needed.

6. **Future Database Integration**: While storing scraped ads in React state for now, structure the data to be easily persisted to a database later. Consider:
   - Adding a `source` field to distinguish scraped vs manually added ads
   - Adding timestamps (scrapedAt, createdAt)
   - Preparing for deduplication logic

7. **Performance**: The Apify scraping can take several seconds to minutes depending on resultsLimit. Ensure:
   - Proper loading states
   - User feedback during long operations
   - Timeout handling (suggest 5-minute timeout)
   - Consider background jobs for large scraping operations (future enhancement)

8. **Cost Considerations**: Each Apify run consumes credits. The dialog should show a warning about costs and confirm before starting large scrapes (e.g., resultsLimit > 50).

9. **Region Mapping**: The region parameter uses ISO 3166-1 alpha-2 codes (FR, BE, DE). Provide a user-friendly dropdown with country names mapped to codes.

10. **Error Recovery**: If scraping partially fails (some creatives succeed, others fail), still display the successful results rather than failing completely.

### API Security

- The APIFY_API_TOKEN should NEVER be exposed to the client
- All Apify calls must go through the Next.js API route
- Validate and sanitize all user inputs before passing to Apify
- Consider adding rate limiting to prevent abuse (future enhancement)

### UI/UX Considerations

- Show clear distinction between static (mock) ads and scraped (real) ads
- Add a filter to show "Scraped Only" or "Static Only" ads
- Consider adding a "Last Scraped" timestamp to show data freshness
- Add a "Re-scrape" button to refresh data for a competitor
- Show scraping progress if possible (Apify provides progress updates)

### Testing Strategy

- Test with real Google Advertiser IDs from various industries
- Test with different date ranges (recent vs historical)
- Test with different regions to verify regional ad variations
- Test error scenarios: invalid advertiser ID, expired API token, network failures
- Test edge cases: competitors with zero ads, very high resultsLimit
- Verify image rendering with various logo sizes and formats
