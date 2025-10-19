#!/usr/bin/env tsx

/**
 * Script to update existing TEXT ads to use proxy URLs
 * This updates ads that were scraped before the proxy implementation
 */

import 'dotenv/config';
import { db } from '../src/lib/db/client';
import { adCreatives, adVariations } from '../src/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { generateProxyUrl, shouldProxyUrl } from '../src/lib/dashboard/image-proxy-utils';

async function updateTextAdsToUseProxy() {
  console.log('🔄 Updating TEXT ads to use proxy URLs\n');

  try {
    // Get all TEXT creatives with TPC preview URLs
    const textCreatives = await db
      .select()
      .from(adCreatives)
      .where(eq(adCreatives.format, 'TEXT'));

    console.log(`Found ${textCreatives.length} TEXT creatives\n`);

    let updatedCount = 0;
    let skippedCount = 0;

    for (const creative of textCreatives) {
      if (!creative.previewUrl) {
        console.log(`⚠️  Creative ${creative.id} has no preview URL, skipping`);
        skippedCount++;
        continue;
      }

      // Check if preview URL needs proxy
      if (!shouldProxyUrl(creative.previewUrl)) {
        console.log(`ℹ️  Creative ${creative.id} doesn't need proxy, skipping`);
        skippedCount++;
        continue;
      }

      // Generate proxy URL
      const proxyUrl = generateProxyUrl(creative.previewUrl);

      console.log(`📝 Updating creative ${creative.id}`);
      console.log(`  Original URL: ${creative.previewUrl}`);
      console.log(`  Proxy URL: ${proxyUrl}`);

      // Get all variations for this creative
      const variations = await db
        .select()
        .from(adVariations)
        .where(eq(adVariations.creativeId, creative.id));

      console.log(`  Found ${variations.length} variations to update`);

      // Update each variation with the proxy URL
      for (const variation of variations) {
        await db
          .update(adVariations)
          .set({
            imageUrl: proxyUrl,
            updatedAt: new Date()
          })
          .where(eq(adVariations.id, variation.id));

        console.log(`    ✅ Updated variation ${variation.id}`);
        updatedCount++;
      }

      console.log('');
    }

    // Summary
    console.log('📊 Update Summary:');
    console.log(`  Total TEXT creatives: ${textCreatives.length}`);
    console.log(`  Variations updated: ${updatedCount}`);
    console.log(`  Creatives skipped: ${skippedCount}`);

    // Verify the updates
    console.log('\n🔍 Verifying updates...');
    const updatedVariations = await db
      .select({
        variation: adVariations,
        creative: adCreatives
      })
      .from(adVariations)
      .innerJoin(adCreatives, eq(adVariations.creativeId, adCreatives.id))
      .where(
        and(
          eq(adCreatives.format, 'TEXT')
        )
      )
      .limit(3);

    console.log('Sample updated variations:');
    for (const { variation, creative } of updatedVariations) {
      console.log(`  Creative ${creative.id}:`);
      console.log(`    Headline: ${variation.headline}`);
      console.log(`    Image URL: ${variation.imageUrl || 'NULL'}`);
      console.log(`    Has proxy: ${variation.imageUrl?.includes('/api/proxy-image') ? '✅ YES' : '❌ NO'}`);
    }

  } catch (error) {
    console.error('❌ Error updating TEXT ads:', error);
  } finally {
    process.exit(0);
  }
}

// Run the update
updateTextAdsToUseProxy().catch(console.error);