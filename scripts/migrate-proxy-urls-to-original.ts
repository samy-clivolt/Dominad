import 'dotenv/config';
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