# Refactor: Store Original URLs Instead of Proxy URLs in Database

## Bug Description
Currently, the system stores proxy URLs (`/api/proxy-image?url=...`) directly in the database instead of the original URLs. This causes issues when tools need to fetch images for analysis, as they receive relative proxy URLs that need special handling. This is architectural debt that makes the system fragile and couples our storage layer with our proxy implementation.

## Problem Statement
The current approach of storing proxy URLs in the database has several problems:
1. **Data pollution**: Database contains implementation details (proxy URLs) instead of raw data
2. **Complexity**: Every tool that needs images must handle proxy URL construction
3. **Inflexibility**: Cannot change proxy strategy without migrating all data
4. **Analysis issues**: Image analysis tools fail when receiving relative proxy URLs
5. **Debugging difficulties**: Hard to see original URLs in database

## Solution Statement
Refactor the entire URL handling architecture to:
1. **Store original URLs** in the database (e.g., `https://tpc.googlesyndication.com/...`)
2. **Apply proxy transformation only when needed** (in UI components and fetch operations)
3. **Migrate existing proxy URLs** back to original URLs
4. **Centralize proxy logic** in utility functions that components and tools can use

## Steps to Reproduce
1. Check any image ad in the database - imageUrl contains `/api/proxy-image?url=...`
2. Try to analyze an image ad - fails with fetch error
3. Look at the data flow - proxy URLs are stored and passed everywhere

## Root Cause Analysis
The root cause is an architectural decision made in `apify-transformer.ts` where proxy URLs are generated during data ingestion and stored in the database. This was done to simplify frontend display, but it creates problems for backend processing and data portability. The transformer applies `generateProxyUrl()` before storing, which means we lose the original URL and store a relative proxy URL instead.

## Relevant Files
Use these files to fix the bug:

- `src/lib/dashboard/apify-transformer.ts` - Currently applies proxy during storage, needs to stop
- `src/lib/dashboard/ad-transformer.ts` - Transforms between schemas, needs to preserve original URLs
- `src/components/dashboard/ads/AdDetailDialog.tsx` - Needs to apply proxy when displaying images
- `src/components/dashboard/competitor-detail/AdCard.tsx` - Needs to apply proxy when displaying images
- `src/mastra/tools/image-ad-analysis.ts` - Needs to handle original URLs and apply proxy when fetching
- `src/lib/dashboard/image-proxy-utils.ts` - Utility functions for proxy logic
- `scripts/migrate-proxy-urls-to-original.ts` - New migration script to fix existing data

### New Files
- `scripts/migrate-proxy-urls-to-original.ts` - Migration script to extract original URLs from proxy URLs

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Create Migration Script to Extract Original URLs
Create `scripts/migrate-proxy-urls-to-original.ts`:
```typescript
import { db } from '@/lib/db/client';
import { adCreatives, adVariations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { logger } from '@/lib/logger';

/**
 * Extracts the original URL from a proxy URL
 * Example: /api/proxy-image?url=https%3A%2F%2Ftpc.googlesyndication.com%2F...
 * Returns: https://tpc.googlesyndication.com/...
 */
function extractOriginalUrlFromProxy(proxyUrl: string): string | null {
  if (!proxyUrl || !proxyUrl.startsWith('/api/proxy-image?url=')) {
    return proxyUrl; // Not a proxy URL, return as-is
  }

  try {
    const urlParam = proxyUrl.replace('/api/proxy-image?url=', '');
    return decodeURIComponent(urlParam);
  } catch (error) {
    console.error('Failed to decode proxy URL:', proxyUrl, error);
    return null;
  }
}

async function migrateProxyUrls() {
  console.log('Starting migration of proxy URLs to original URLs...');

  // Migrate ad_creatives.previewUrl
  const creatives = await db.select().from(adCreatives).execute();
  let creativesUpdated = 0;

  for (const creative of creatives) {
    if (creative.previewUrl?.startsWith('/api/proxy-image')) {
      const originalUrl = extractOriginalUrlFromProxy(creative.previewUrl);
      if (originalUrl) {
        await db.update(adCreatives)
          .set({ previewUrl: originalUrl })
          .where(eq(adCreatives.id, creative.id))
          .execute();
        creativesUpdated++;
        console.log(`Updated creative ${creative.id}: ${creative.previewUrl} -> ${originalUrl}`);
      }
    }
  }

  // Migrate ad_variations.imageUrl
  const variations = await db.select().from(adVariations).execute();
  let variationsUpdated = 0;

  for (const variation of variations) {
    if (variation.imageUrl?.startsWith('/api/proxy-image')) {
      const originalUrl = extractOriginalUrlFromProxy(variation.imageUrl);
      if (originalUrl) {
        await db.update(adVariations)
          .set({ imageUrl: originalUrl })
          .where(eq(adVariations.id, variation.id))
          .execute();
        variationsUpdated++;
        console.log(`Updated variation ${variation.id}: ${variation.imageUrl} -> ${originalUrl}`);
      }
    }
  }

  console.log(`Migration complete!`);
  console.log(`- Creatives updated: ${creativesUpdated}`);
  console.log(`- Variations updated: ${variationsUpdated}`);

  // Verify a sample
  const sampleCreative = await db.select().from(adCreatives).limit(1).execute();
  console.log('Sample creative after migration:', sampleCreative[0]?.previewUrl);
}

migrateProxyUrls()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
```

Add to package.json scripts:
```json
"db:migrate-urls": "tsx scripts/migrate-proxy-urls-to-original.ts"
```

### 2. Update Apify Transformer to Store Original URLs
Open `src/lib/dashboard/apify-transformer.ts` and modify the image URL handling (around lines 280-330):

Replace the current logic:
```typescript
// OLD CODE - REMOVE THIS
if (rawImageUrl && shouldProxyUrl(rawImageUrl)) {
  imageUrl = generateProxyUrl(rawImageUrl);
} else {
  imageUrl = rawImageUrl;
}
```

With:
```typescript
// NEW CODE - Store original URL
imageUrl = rawImageUrl; // Always store the original URL
```

Do this for all three places:
- VIDEO format handling (~line 285)
- IMAGE format handling (~line 294-299)
- TEXT format handling (~line 311-317)

### 3. Update AdDetailDialog to Apply Proxy When Displaying
Open `src/components/dashboard/ads/AdDetailDialog.tsx`:

Add import at the top:
```typescript
import { shouldProxyUrl, generateProxyUrl } from '@/lib/dashboard/image-proxy-utils';
```

Update image display logic (around line 430-450):
```typescript
// Get the original image URL
const currentVariation = ad.variations?.[currentVariationIndex];
const variationImageUrl = currentVariation?.imageUrl || currentVariation?.logoUri;
const originalImageUrl = variationImageUrl || ad.imageUrl || fallbackImageUrl;

// Apply proxy ONLY for display if needed
let displayImageUrl = originalImageUrl;
if (originalImageUrl && !originalImageUrl.startsWith('/api/proxy-image')) {
  // Only proxy if not already proxied and needs it
  if (shouldProxyUrl(originalImageUrl)) {
    displayImageUrl = generateProxyUrl(originalImageUrl);
  }
}
```

Apply similar changes to the other image display section (around line 540-560).

### 4. Update AdCard Component to Apply Proxy When Displaying
Open `src/components/dashboard/competitor-detail/AdCard.tsx`:

Find where images are displayed and apply proxy:
```typescript
// Apply proxy for display
const displayImageUrl = ad.imageUrl && shouldProxyUrl(ad.imageUrl)
  ? generateProxyUrl(ad.imageUrl)
  : ad.imageUrl;
```

### 5. Update Image Ad Analysis Tool to Handle Original URLs
Open `src/mastra/tools/image-ad-analysis.ts`:

Replace the `fetchImageAsBase64` function:
```typescript
async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  try {
    let urlToFetch: string;

    // Handle different URL formats
    if (!imageUrl) {
      throw new Error('Image URL is required');
    }

    if (imageUrl.startsWith('/')) {
      // This is a relative URL (shouldn't happen after migration, but handle gracefully)
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      urlToFetch = `${baseUrl}${imageUrl}`;
    } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      // This is an absolute URL
      if (needsProxy(imageUrl)) {
        // Need to fetch through our proxy to avoid CORS
        const proxyPath = getProxiedUrl(imageUrl);
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        urlToFetch = `${baseUrl}${proxyPath}`;
        console.log('Fetching through proxy:', urlToFetch);
      } else {
        // Can fetch directly
        urlToFetch = imageUrl;
        console.log('Fetching directly:', urlToFetch);
      }
    } else {
      throw new Error(`Invalid image URL format: ${imageUrl}`);
    }

    const response = await fetch(urlToFetch);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';

    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error fetching image:', error);
    throw new Error(`Failed to fetch image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
```

### 6. Update Image Proxy Utils for Clarity
Open `src/lib/dashboard/image-proxy-utils.ts` and add a helper function:
```typescript
/**
 * Checks if a URL is already a proxy URL
 */
export function isProxyUrl(url: string): boolean {
  return url.startsWith('/api/proxy-image');
}

/**
 * Ensures a URL is properly proxied if needed
 * Handles both original and already-proxied URLs
 */
export function ensureProxiedUrl(url: string): string {
  if (!url) return '';

  // Already proxied
  if (isProxyUrl(url)) {
    return url;
  }

  // Check if needs proxy
  if (shouldProxyUrl(url)) {
    return generateProxyUrl(url);
  }

  // Use as-is
  return url;
}
```

### 7. Run Migration Script
Execute the migration to fix existing data:
```bash
pnpm db:migrate-urls
```

This will:
- Extract original URLs from all proxy URLs in the database
- Update ad_creatives.previewUrl
- Update ad_variations.imageUrl
- Show progress and results

### 8. Test All Components
Test each part of the system:
1. **New data ingestion**: Scrape new ads and verify original URLs are stored
2. **Display in UI**: Verify images still display correctly with proxy applied at runtime
3. **Image analysis**: Test "Analyze Ad" button works with original URLs
4. **Text analysis**: Verify text ad analysis still works
5. **Video analysis**: Verify video ad analysis still works

### 9. Add Database Validation
Create a quick validation script to ensure no proxy URLs remain:
```typescript
// scripts/validate-no-proxy-urls.ts
import { db } from '@/lib/db/client';
import { adCreatives, adVariations } from '@/lib/db/schema';
import { like, or } from 'drizzle-orm';

async function validateNoProxyUrls() {
  const creativesWithProxy = await db.select()
    .from(adCreatives)
    .where(like(adCreatives.previewUrl, '/api/proxy-image%'))
    .execute();

  const variationsWithProxy = await db.select()
    .from(adVariations)
    .where(like(adVariations.imageUrl, '/api/proxy-image%'))
    .execute();

  if (creativesWithProxy.length > 0 || variationsWithProxy.length > 0) {
    console.error('❌ Proxy URLs still found in database!');
    console.error(`Creatives: ${creativesWithProxy.length}`);
    console.error(`Variations: ${variationsWithProxy.length}`);
    process.exit(1);
  }

  console.log('✅ No proxy URLs found in database!');
  process.exit(0);
}

validateNoProxyUrls();
```

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm db:migrate-urls` - Run migration to fix existing proxy URLs in database
- `tsx scripts/validate-no-proxy-urls.ts` - Verify no proxy URLs remain in database
- `pnpm dev` - Start development server
- `pnpm build` - Ensure build succeeds
- Manual test: View competitor ads page - images should display correctly
- Manual test: Click "Analyze Ad" on image ad - analysis should complete
- Manual test: Click "Analyze Ad" on text ad - analysis should complete
- Manual test: Scrape new ads - verify original URLs are stored in DB
- Manual test: Check network tab - `/api/proxy-image` requests only when displaying
- Database check: Query `ad_creatives` and `ad_variations` - URLs should be original format

## Notes
- **Breaking change**: This changes how URLs are stored in the database
- **Migration required**: Existing proxy URLs must be migrated to original URLs
- **Performance**: No impact - proxy is still applied, just at display time instead of storage time
- **Benefits**: Cleaner data model, easier debugging, more flexible proxy strategy
- **Rollback plan**: Keep the migration script reversible by creating a reverse migration if needed
- **Testing**: Thoroughly test all image display paths after migration
- **Environment variable**: Ensure `NEXT_PUBLIC_APP_URL` is set in production for proper proxy URL construction