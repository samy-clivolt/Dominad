# Feature: Add Text and Image Ads Scraping Support

## Metadata
prompt: `Je veux utiliser notre actuel google ads scraper, documenté en détail dans ai_docs/apis/google-ads-scraper.md, je veux ajouter la possibilité de scraper des ads text et image en plus des videos qui sont actuellement la seule fonctionnalité implémenté`

## Feature Description
This feature extends the existing Google Ads scraper to support text and image ads in addition to the currently implemented video ads functionality. The system will allow users to select which ad formats to scrape (TEXT, IMAGE, VIDEO) and which platforms to target (Google Search, YouTube, Display Network). The scraper will handle all three formats seamlessly, transforming and storing the data in the normalized schema while maintaining backward compatibility with existing functionality.

## User Story
As a digital marketer using Dominad
I want to scrape text and image ads from Google Ads in addition to video ads
So that I can have a complete view of my competitors' advertising strategies across all formats and platforms

## Problem Statement
Currently, Dominad only scrapes YouTube video ads due to hardcoded URL parameters (`platform=YOUTUBE&format=VIDEO`) in the scraping API route. This limitation prevents users from analyzing competitors' text-based search ads and display image ads, which represent a significant portion of Google Ads inventory. Users need comprehensive competitive intelligence across all ad formats to make informed marketing decisions.

## Solution Statement
We will modify the Google Ads scraping system to support configurable ad formats. Users will be required to select at least one ad format (Text, Image, Video) through an enhanced UI dialog with checkboxes. The system will make a single API request with multiple format parameters when multiple formats are selected. The default selection will be TEXT ads only. Results will be limited to 30 total ads (default 10) shared across all selected formats. The system will NOT use or store base64 logoUri data. Multiple ad variations will be displayed as a count badge in AdCard and as a carousel in AdDetailDialog.

## Relevant Files
Use these files to implement the feature:

- `src/app/api/scrape-google-ads/route.ts` - API route that needs modification to support configurable formats
- `src/components/dashboard/competitor-detail/GoogleAdsScrapeDialog.tsx` - UI dialog that needs format/platform selection
- `src/components/dashboard/competitor-detail/AdCard.tsx` - Ad card component that needs format-specific rendering logic
- `src/components/dashboard/competitor-detail/AdTimeline.tsx` - Timeline component (minimal changes for filtering)
- `src/lib/dashboard/apify-transformer.ts` - Transformer that already handles all formats but needs validation
- `src/lib/dashboard/types.ts` - Type definitions that may need updates for new parameters
- `src/lib/db/schema.ts` - Database schema already supports all formats (format field in ad_creatives)
- `ai_docs/apis/google-ads-scraper.md` - Documentation showing all supported formats

### New Files
- `src/lib/dashboard/ad-format-utils.ts` - Utility functions for building format-specific URLs and handling format logic
- `src/components/dashboard/competitor-detail/AdFormatSelector.tsx` - Reusable component for selecting ad formats

## Implementation Plan
### Phase 1: Foundation
Create utility functions and types for handling multiple ad formats. Build the format selector component and update type definitions to include format and platform selection parameters.

### Phase 2: Core Implementation
Modify the API route to accept format and platform parameters, update the URL builder to handle multiple formats, and ensure the transformer correctly processes all ad types. Update the UI dialog to include format selection options.

### Phase 3: Integration
Test the complete flow with different format combinations, ensure backward compatibility with existing video-only scraping, and validate that all ad formats are correctly stored and displayed in the UI.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create Ad Format Utilities
- Create `src/lib/dashboard/ad-format-utils.ts` with helper functions
- Define constants for ad formats (TEXT, IMAGE, VIDEO)
- Define format-to-platform mapping (TEXT→SEARCH, IMAGE→DISPLAY, VIDEO→YOUTUBE)
- Create function to build Apify URL (empty params for all, or specific format params)
- Note: Cannot mix different platform/format combinations in single request

### 2. Update Type Definitions
- Modify `ScrapeGoogleAdsRequest` in `src/lib/dashboard/types.ts` to include optional `formats` array
- Add type for format selection: `AdFormat = 'TEXT' | 'IMAGE' | 'VIDEO'`
- Set default format to `['TEXT']` when not specified
- Do NOT add platforms array (formats determine platforms automatically)

### 3. Create Format Selector Component
- Create `src/components/dashboard/competitor-detail/AdFormatSelector.tsx`
- Implement checkbox group for formats (Text, Image, Video)
- Default selection: TEXT only
- Add validation to ensure at least one format is selected
- Display warning about request latency when no formats selected
- Include helper text explaining format-platform mapping (TEXT→Search, IMAGE→Display, VIDEO→YouTube)

### 4. Update API Route Request Schema
- Modify `requestSchema` in `src/app/api/scrape-google-ads/route.ts`
- Add optional `formats` array field with default `['TEXT']`
- Update `resultsLimit` to have max of 30 and default of 10
- Add validation to ensure at least one format is selected
- Do NOT add platforms field (determined automatically by format)

### 5. Modify URL Builder Function
- Update `buildApifyInput` function in the API route
- Remove hardcoded `&platform=YOUTUBE&format=VIDEO` parameters
- If no formats specified, don't add format parameter (gets all formats)
- For multiple formats, use repeated parameters: `&format=TEXT&format=IMAGE&format=VIDEO`
- Single API request regardless of format count (no separate requests)

### 6. Update Scrape Dialog UI
- Import and use `AdFormatSelector` in `GoogleAdsScrapeDialog.tsx`
- Add format selection to the form schema
- Default to TEXT format selected
- Update form validation to require at least one format
- Pass selected formats to the API request
- Show estimated latency based on format selection

### 7. Enhance Transformer Validation
- Review `apify-transformer.ts` to ensure it handles all formats correctly
- Add specific handling for TEXT format ads (no video URLs, no images)
- Add specific handling for IMAGE format ads (use previewUrl only, IGNORE logoUri base64)
- Ensure platform extraction works correctly (TEXT→Search, IMAGE→Display, VIDEO→YouTube)
- Do NOT store or process logoUri field at all

### 8. Update Ad Display Components

#### AdCard.tsx Updates:
- Display only ONE variation (first) in the card
- Show variations count badge: `"{variations.length} variations"` if > 1
- Text ads: Show gradient background with headline text (no image)
- Image ads: Show preview image from previewUrl only
- Video ads: Keep existing thumbnail + play icon
- **Platform badges**: TEXT→"Google Search", IMAGE→"Display", VIDEO→"YouTube"
- Hide view count for TEXT/IMAGE formats

#### AdDetailDialog.tsx Updates:
- Add carousel component for multiple variations
- Display ALL variations with headline + description
- Navigation arrows to cycle through variations
- Show variation counter: "1 of 3"
- Display clickThroughUrl for each variation
- NO logoUri usage anywhere

### 9. Add Format-Specific Tests
- Create test cases for TEXT format scraping
- Create test cases for IMAGE format scraping
- Create test cases for mixed format scraping
- Test platform-specific filtering
- Test backward compatibility with existing video-only functionality

### 10. Update Documentation
- Update inline documentation in modified files
- Add JSDoc comments for new utility functions
- Update API route documentation with new parameters
- Create usage examples for different format combinations

## Testing Strategy
### Unit Tests
- Test URL builder with different format/platform combinations
- Test transformer handles all format types correctly
- Test validation logic for format/platform selection
- Test backward compatibility with default parameters

### Edge Cases
- No formats selected (must show validation error and prevent submission)
- Results exceed 30 ads limit (should return first 30)
- TEXT format returns 0 results but VIDEO has results (show partial results)
- Variations array empty or missing (handle gracefully)
- logoUri present in data (must be ignored completely)
- Mixed format results with varying impression data
- User selects all 3 formats (single API request, max 30 total)

## Acceptance Criteria
- [ ] Users can select which ad formats to scrape (Text, Image, Video)
- [ ] At least one format MUST be selected (validation error if none)
- [ ] Default selection is TEXT format only
- [ ] Maximum 30 ads returned total (shared across all formats)
- [ ] Text ads are correctly scraped and stored (no logoUri processing)
- [ ] Image ads use previewUrl only (logoUri ignored)
- [ ] Video ads continue to work as before
- [ ] Single API request made regardless of format count
- [ ] AdCard shows variations count badge when > 1 variation
- [ ] AdDetailDialog shows carousel of ALL variations
- [ ] Platform badges correctly mapped (TEXT→Search, IMAGE→Display, VIDEO→YouTube)
- [ ] User preferences for format selection saved for future use

## Validation Commands
Execute these commands to validate the feature is complete:

- `pnpm dev` - Start the development server
- `pnpm db:studio` - Verify database schema supports all formats
- `pnpm tsc --noEmit` - Ensure TypeScript compilation succeeds
- `pnpm lint` - Verify code follows project standards
- Manual test: Scrape a competitor with TEXT ads only
- Manual test: Scrape a competitor with IMAGE ads only
- Manual test: Scrape a competitor with all formats selected
- Manual test: Verify default behavior (should default to TEXT format)
- Manual test: Verify validation error when no formats selected

## Notes
- **API Behavior**:
  - Single request with multiple format parameters: `&format=TEXT&format=IMAGE&format=VIDEO`
  - No format parameter = returns all formats
  - Results limit (30 max, 10 default) is shared across all formats
- **Data Handling**:
  - Do NOT use or store logoUri (base64 data) - completely ignore this field
  - Use previewUrl for image ads, not logoUri
  - Platform is determined by format: TEXT→Search, IMAGE→Display, VIDEO→YouTube
- **UI Requirements**:
  - Default: TEXT format pre-selected
  - Force at least one format selection with validation
  - Show latency warning when changing formats
  - AdCard: Show only first variation + count badge
  - AdDetailDialog: Carousel with ALL variations
- **User Preferences**:
  - Save format selection as user preference for next time
  - Future: Separate analysis by format in reports
- **Test Data**: Example advertisers available in `ai_docs/apis/outputs/google-ads-scraper-output.json`