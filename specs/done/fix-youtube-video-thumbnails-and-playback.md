# Chore: Fix YouTube Video Thumbnails and Video Playback

## Chore Description
The Dominad application successfully scrapes YouTube video ads via Apify and saves them to the database. However, there are two critical display issues:

1. **Thumbnails not displaying in AdTimeline**: Video thumbnails from YouTube are not showing in the ad timeline interface
2. **Videos not playing in AdDetailDialog**: The detail dialog shows "Video not available" instead of displaying the actual YouTube video

**Root Cause Analysis:**
- The `previewUrl` field for VIDEO format ads contains Apify storage URLs (e.g., `https://api.apify.com/v2/key-value-stores/...`) instead of YouTube thumbnail URLs
- The `imageUrl` field (used for display) is set to `previewUrl` which doesn't work for YouTube thumbnails
- Apify provides a `videoUrl` field in variations (e.g., `https://www.youtube.com/watch?v=PMiiXLXo4Kw`) that contains the actual YouTube video ID
- The AdDetailDialog attempts to display videos using the `imageUrl` field with a `<video>` tag, which doesn't work for YouTube URLs

**Solution Overview:**
1. Extract YouTube video IDs from `videoUrl` in Apify variations
2. Generate proper YouTube thumbnail URLs using the video ID
3. Store both the YouTube video URL and thumbnail URL in the database
4. Add a new field `videoUrl` to the Ad type and database schema
5. Update AdTimeline to display YouTube thumbnails correctly
6. Update AdDetailDialog to embed a YouTube iframe player instead of using `<video>` tag

## Relevant Files
Use these files to resolve the chore:

### Core Data Transformation
- **src/lib/dashboard/apify-transformer.ts** - Transforms Apify data to internal Ad format
  - Currently maps `previewUrl` directly to `imageUrl` (line 218)
  - Needs to extract video IDs from `videoUrl` in variations
  - Must generate YouTube thumbnail URLs
  - Should handle both thumbnail generation and video URL extraction for VIDEO format ads

### Type Definitions & Schema
- **src/lib/dashboard/types.ts** - TypeScript type definitions
  - `Ad` interface (lines 105-123) needs a new `videoUrl` field
  - Currently has `imageUrl` for thumbnails and `previewUrl` for preview links
  - Need to add optional `videoUrl?: string` field for YouTube video URLs

- **src/lib/db/schema.ts** - Database schema definition
  - `ads` table schema (lines 36-67) needs a new `videoUrl` column
  - Should be added as `videoUrl: text("video_url")` (optional field)
  - Will require a new migration file to be generated

### API Route
- **src/app/api/scrape-google-ads/route.ts** - Google Ads scraping endpoint
  - Handles transformation and saving of ads (lines 144-246)
  - Currently uses `transformApifyResponseToAds` function
  - Needs to pass the new `videoUrl` field when saving to database (line 220)
  - No major changes needed, will automatically include new field from transformer

### UI Components
- **src/components/dashboard/competitor-detail/AdTimeline.tsx** - Timeline displaying ads
  - Shows ad cards in a grid (line 216)
  - Uses `AdCard` component which handles image/video display
  - No direct changes needed (delegated to AdCard component)

- **src/components/dashboard/competitor-detail/AdCard.tsx** - Individual ad card
  - Lines 26-50: Attempts to display video using `<video>` tag with `ad.imageUrl`
  - Currently has error handling for video failures (line 17, 37)
  - Should display YouTube thumbnails in the card preview
  - Keep existing video preview behavior but ensure thumbnails load correctly

- **src/components/dashboard/ads/AdDetailDialog.tsx** - Ad detail modal
  - Lines 101-118: Uses `<video>` tag to play videos from `ad.imageUrl`
  - Shows "Video not available" when video fails to load (line 115)
  - Needs to detect YouTube videos and use iframe embed instead
  - Should use the new `videoUrl` field to embed YouTube videos

### Utility Functions
- **src/lib/dashboard/utils.ts** - Dashboard utility functions
  - Contains helper functions for formatting and validation
  - New utility functions needed for YouTube ID extraction and URL generation

### New Files

#### src/lib/dashboard/youtube-utils.ts
New utility file for YouTube-specific operations:
- Extract video ID from YouTube URLs
- Generate thumbnail URLs (maxresdefault, hqdefault fallback)
- Validate YouTube URLs
- Generate embed URLs for iframe player

#### drizzle/XXXX_add_video_url_to_ads.sql
New migration file to add `videoUrl` column to ads table:
- Generated via `pnpm db:generate` after updating schema
- Adds nullable `video_url` TEXT column to ads table

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Create YouTube Utility Functions
Create `src/lib/dashboard/youtube-utils.ts` with the following functions:

- **`extractYouTubeVideoId(url: string): string | null`**
  - Extract video ID from various YouTube URL formats:
    - `https://www.youtube.com/watch?v=VIDEO_ID`
    - `https://youtu.be/VIDEO_ID`
    - `https://m.youtube.com/watch?v=VIDEO_ID`
  - Use regex to handle query parameters and edge cases
  - Return null if URL is invalid or not a YouTube URL

- **`generateYouTubeThumbnailUrl(videoId: string, quality?: 'maxresdefault' | 'hqdefault' | 'mqdefault' | 'sddefault'): string`**
  - Generate YouTube thumbnail URL from video ID
  - Default quality: 'hqdefault' (480x360, always available)
  - Format: `https://i.ytimg.com/vi/{VIDEO_ID}/{quality}.jpg`
  - 'maxresdefault' (1280x720) may not be available for all videos
  - Return 'hqdefault' as safe fallback

- **`generateYouTubeEmbedUrl(videoId: string): string`**
  - Generate YouTube embed URL for iframe
  - Format: `https://www.youtube.com/embed/{VIDEO_ID}`
  - Include standard parameters: `?autoplay=0&rel=0&modestbranding=1`

- **`isYouTubeUrl(url: string): boolean`**
  - Check if a URL is a valid YouTube URL
  - Return true for youtube.com and youtu.be domains
  - Case-insensitive domain matching

### Step 2: Update Type Definitions
Update `src/lib/dashboard/types.ts`:

- Add `videoUrl?: string` field to the `Ad` interface (after line 119)
  - Optional field since not all ads are videos
  - JSDoc comment: "YouTube video URL for video ads (e.g., https://www.youtube.com/watch?v=VIDEO_ID)"

### Step 3: Update Database Schema
Update `src/lib/db/schema.ts`:

- Add `videoUrl: text("video_url")` field to the `ads` table schema (after line 54, before `createdAt`)
  - Optional/nullable field
  - No default value needed

- Generate migration:
  ```bash
  pnpm db:generate
  ```
  - This creates a new migration file in `drizzle/` directory

- Apply migration to database:
  ```bash
  pnpm db:push
  ```

### Step 4: Update Apify Transformer
Update `src/lib/dashboard/apify-transformer.ts`:

- Import YouTube utilities at top of file:
  ```typescript
  import { extractYouTubeVideoId, generateYouTubeThumbnailUrl, isYouTubeUrl } from './youtube-utils';
  ```

- Update `ApifyVariation` interface (line 43) to include `videoUrl`:
  ```typescript
  interface ApifyVariation {
    clickUrl: string;
    description: string;
    logoUri?: string;
    headline: string;
    videoUrl?: string; // YouTube video URL for VIDEO format ads
  }
  ```

- Update `transformApifyCreativeToAds` function (lines 162-231):
  - After line 180 (after `const adType = formatToAdType(creative.format);`), add logic to extract video URLs and generate thumbnails:
    ```typescript
    // Extract YouTube video URL and thumbnail for VIDEO ads
    let youtubeVideoUrl: string | undefined;
    let youtubeThumbnailUrl: string | undefined;

    if (creative.format === 'VIDEO' && creative.variations.length > 0) {
      // Get videoUrl from first variation (all variations typically share the same video)
      const firstVariationVideoUrl = creative.variations[0].videoUrl;

      if (firstVariationVideoUrl && isYouTubeUrl(firstVariationVideoUrl)) {
        const videoId = extractYouTubeVideoId(firstVariationVideoUrl);

        if (videoId) {
          youtubeVideoUrl = firstVariationVideoUrl;
          youtubeThumbnailUrl = generateYouTubeThumbnailUrl(videoId, 'hqdefault');

          console.info('Extracted YouTube video data', {
            creativeId: creative.creativeId,
            videoId,
            videoUrl: youtubeVideoUrl,
            thumbnailUrl: youtubeThumbnailUrl,
          });
        }
      }
    }
    ```

  - Update the Ad object mapping (line 212-230) to use YouTube thumbnail and video URL:
    ```typescript
    return creative.variations.map((variation, index) => ({
      id: `${creative.creativeId}-v${index}`,
      competitorId,
      title: variation.headline || 'Untitled Ad',
      description: variation.description || '',
      platform: platform as 'Google Search' | 'Google Display' | 'YouTube' | 'Facebook' | 'Instagram' | 'LinkedIn',
      imageUrl: youtubeThumbnailUrl || creative.previewUrl || variation.logoUri || undefined, // Use YouTube thumbnail if available
      detectedDate: creative.lastShown,
      firstSeenDate,
      lastSeenDate,
      status: 'Active' as const,
      adType,
      targetKeywords: [],
      clickThroughUrl: variation.clickUrl,
      previewUrl: creative.previewUrl,
      videoUrl: youtubeVideoUrl, // Add YouTube video URL
      impressionsLowerBound: totalLowerBound,
      impressionsUpperBound: totalUpperBound,
      regions,
    }));
    ```

### Step 5: Update Scraping API Route
Update `src/app/api/scrape-google-ads/route.ts`:

- Update the `adsToSave` mapping (lines 204-222) to include `videoUrl`:
  ```typescript
  const adsToSave = ads.map((ad) => ({
    id: nanoid(),
    competitorId: validatedData.competitorId,
    title: ad.title,
    description: ad.description,
    platform: ad.platform,
    imageUrl: ad.imageUrl,
    detectedDate: ad.detectedDate,
    firstSeenDate: ad.firstSeenDate,
    lastSeenDate: ad.lastSeenDate,
    status: ad.status,
    adType: ad.adType,
    targetKeywords: ad.targetKeywords,
    clickThroughUrl: ad.clickThroughUrl,
    previewUrl: ad.previewUrl,
    videoUrl: ad.videoUrl, // Add this line
    impressionsLowerBound: ad.impressionsLowerBound,
    impressionsUpperBound: ad.impressionsUpperBound,
    regions: ad.regions,
  }));
  ```

- Update the `adsResponse` mapping (lines 228-246) to include `videoUrl`:
  ```typescript
  const adsResponse = savedAds.map(ad => ({
    id: ad.id,
    competitorId: ad.competitorId,
    title: ad.title,
    description: ad.description,
    platform: ad.platform as Ad['platform'],
    imageUrl: ad.imageUrl || undefined,
    detectedDate: ad.detectedDate,
    firstSeenDate: ad.firstSeenDate,
    lastSeenDate: ad.lastSeenDate,
    status: ad.status as Ad['status'],
    adType: ad.adType,
    targetKeywords: ad.targetKeywords || undefined,
    clickThroughUrl: ad.clickThroughUrl || undefined,
    previewUrl: ad.previewUrl || undefined,
    videoUrl: ad.videoUrl || undefined, // Add this line
    impressionsLowerBound: ad.impressionsLowerBound || undefined,
    impressionsUpperBound: ad.impressionsUpperBound || undefined,
    regions: ad.regions || undefined,
  }));
  ```

### Step 6: Update AdCard Component for Thumbnail Display
Update `src/components/dashboard/competitor-detail/AdCard.tsx`:

No changes needed - the component already correctly handles `imageUrl` which will now contain the YouTube thumbnail URL. The existing error handling (lines 16-17) will show a fallback if the thumbnail fails to load.

Verify behavior:
- When `imageUrl` contains YouTube thumbnail URL, it displays the thumbnail
- Video icon overlay (lines 39-41) shows for video ads
- Fallback gradient (lines 53-59) displays if thumbnail fails to load

### Step 7: Update AdDetailDialog for YouTube Video Playback
Update `src/components/dashboard/ads/AdDetailDialog.tsx`:

- Import YouTube utility at top of file (after line 16):
  ```typescript
  import { extractYouTubeVideoId, generateYouTubeEmbedUrl, isYouTubeUrl } from '@/lib/dashboard/youtube-utils';
  ```

- Update the media section (lines 98-137) to detect YouTube videos and use iframe embed:
  ```typescript
  {/* Media Section */}
  {hasMedia && (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Media</h3>
      {isVideo ? (
        <div className="relative w-full h-[500px] bg-muted rounded-lg overflow-hidden">
          {/* Check if this is a YouTube video */}
          {ad.videoUrl && isYouTubeUrl(ad.videoUrl) ? (
            // YouTube video - use iframe embed
            (() => {
              const videoId = extractYouTubeVideoId(ad.videoUrl!);
              if (videoId && !mediaError) {
                const embedUrl = generateYouTubeEmbedUrl(videoId);
                return (
                  <iframe
                    src={embedUrl}
                    title={ad.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                );
              } else {
                return (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-sm text-muted-foreground">Video not available</p>
                  </div>
                );
              }
            })()
          ) : !mediaError && ad.imageUrl ? (
            // Non-YouTube video - use video tag (local file or other source)
            <video
              src={ad.imageUrl}
              controls
              preload="metadata"
              className="w-full h-full object-contain"
              onError={() => setMediaError(true)}
            >
              Your browser does not support the video tag.
            </video>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-muted-foreground">Video not available</p>
            </div>
          )}
        </div>
      ) : (
        // Image ads - keep existing behavior
        <div className="relative w-full h-[500px] bg-muted rounded-lg overflow-hidden">
          {!mediaError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="w-full h-full object-contain"
              onError={() => setMediaError(true)}
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-muted-foreground">Image not available</p>
            </div>
          )}
        </div>
      )}
    </div>
  )}
  ```

- Add video URL to the information grid (after line 207, before closing `</div>`):
  ```typescript
  {ad.videoUrl && (
    <div className="space-y-1 col-span-full">
      <p className="text-sm text-muted-foreground">Video URL</p>
      <a
        href={ad.videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-sm text-blue-600 hover:underline break-all"
      >
        {ad.videoUrl}
        <ExternalLink className="h-3 w-3 flex-shrink-0" />
      </a>
    </div>
  )}
  ```

### Step 8: Update Database Repositories (if needed)
Check `src/lib/db/repositories/ads.ts` to ensure it handles the new `videoUrl` field:

- The repository should automatically handle the new field due to Drizzle's type inference
- Verify `createMany` function includes all fields from the schema
- No manual changes needed if using `insert(ads).values(adsData)` pattern

### Step 9: Run Validation Commands
Execute every command to validate the chore is complete with zero regressions.

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm db:generate` - Generate Drizzle migration for new videoUrl field
- `pnpm db:push` - Apply migration to database
- `pnpm tsc --noEmit` - TypeScript type checking (must pass with no errors)
- `pnpm lint` - ESLint code linting (must pass with no errors)
- `pnpm build` - Production build (must complete successfully)
- `pnpm dev` - Start development server and manually test:
  1. Navigate to competitor detail page
  2. Click "Scrape Google Ads" to fetch fresh YouTube video ads
  3. Verify thumbnails display correctly in AdTimeline
  4. Click on a video ad card to open AdDetailDialog
  5. Verify YouTube video plays in iframe embed
  6. Verify all existing features still work (text ads, filters, pagination)

## Notes

### YouTube Thumbnail Quality Tiers
YouTube provides multiple thumbnail qualities:
- **maxresdefault** (1280x720): Highest quality, not available for all videos
- **hqdefault** (480x360): High quality, always available ✓ (recommended default)
- **mqdefault** (320x180): Medium quality, always available
- **sddefault** (640x480): Standard quality, not always available
- **default** (120x90): Lowest quality, always available

Use **hqdefault** as the default because it offers good quality and is universally available.

### Fallback Strategy
Implement graceful degradation:
1. Try to extract YouTube video ID from `videoUrl` in variations
2. Generate thumbnail URL using `hqdefault` quality
3. If extraction fails, fall back to `previewUrl` (Apify preview)
4. If that fails, fall back to `logoUri` (base64 logo)
5. If all fail, show gradient placeholder with ad title

### YouTube Embed Best Practices
- Use `https://www.youtube.com/embed/VIDEO_ID` format for iframe src
- Include `allow` attribute with required permissions
- Set `allowFullScreen` for full-screen capability
- Add `rel=0` parameter to disable related videos at end
- Add `modestbranding=1` to minimize YouTube branding

### Video URL Storage
The new `videoUrl` field serves two purposes:
1. **Data reference**: Store the original YouTube video URL from Apify
2. **Playback source**: Use for generating iframe embed URLs in the UI

This field is separate from `previewUrl` (Apify's preview storage) and `imageUrl` (thumbnail for display).

### Migration Safety
- The new `video_url` column is nullable, so existing ads remain valid
- No data migration needed for existing records
- New scrapes will automatically populate the field
- Existing functionality for text/image ads remains unchanged

### Performance Considerations
- YouTube thumbnails are served via CDN (fast loading)
- Iframe embeds are lazy-loaded by browser
- No need to download or store videos locally
- Thumbnail URLs are static and cacheable

### Testing Checklist
After implementation, verify:
- [ ] YouTube thumbnails display in AdTimeline cards
- [ ] Video icon overlay shows for video ads
- [ ] Clicking video ad opens AdDetailDialog
- [ ] YouTube video plays in iframe (not "Video not available")
- [ ] Video controls work (play, pause, fullscreen)
- [ ] Fallback displays if YouTube URL is invalid
- [ ] Text ads still display normally (no regression)
- [ ] Image ads still display normally (no regression)
- [ ] Database migration applied successfully
- [ ] No TypeScript errors
- [ ] No ESLint errors
- [ ] Production build succeeds
