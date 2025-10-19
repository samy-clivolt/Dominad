import 'dotenv/config';
import { db } from '@/lib/db/client';
import { adCreatives, adVariations } from '@/lib/db/schema';
import { like, or } from 'drizzle-orm';

async function validateNoProxyUrls() {
  console.log('Validating that no proxy URLs remain in database...');

  // Check ad_creatives.previewUrl
  const creativesWithProxy = await db.select()
    .from(adCreatives)
    .where(like(adCreatives.previewUrl, '/api/proxy-image%'))
    .execute();

  // Check ad_variations.imageUrl
  const variationsWithProxy = await db.select()
    .from(adVariations)
    .where(like(adVariations.imageUrl, '/api/proxy-image%'))
    .execute();

  if (creativesWithProxy.length > 0 || variationsWithProxy.length > 0) {
    console.error('❌ Proxy URLs still found in database!');
    console.error(`  Creatives with proxy URLs: ${creativesWithProxy.length}`);
    console.error(`  Variations with proxy URLs: ${variationsWithProxy.length}`);

    if (creativesWithProxy.length > 0) {
      console.error('\nSample creatives with proxy URLs:');
      creativesWithProxy.slice(0, 3).forEach(creative => {
        console.error(`  - Creative ${creative.id}: ${creative.previewUrl}`);
      });
    }

    if (variationsWithProxy.length > 0) {
      console.error('\nSample variations with proxy URLs:');
      variationsWithProxy.slice(0, 3).forEach(variation => {
        console.error(`  - Variation ${variation.id}: ${variation.imageUrl}`);
      });
    }

    process.exit(1);
  }

  console.log('✅ No proxy URLs found in database!');
  console.log('✅ All URLs are now stored in their original format.');
  process.exit(0);
}

validateNoProxyUrls()
  .catch((error) => {
    console.error('Validation failed:', error);
    process.exit(1);
  });