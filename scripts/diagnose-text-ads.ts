#!/usr/bin/env tsx

/**
 * Diagnostic script for TEXT ads and their image URLs
 * Checks if TEXT ads have proper proxy URLs in the database
 */

import 'dotenv/config';
import { db } from '../src/lib/db/client';
import { ads, adCreatives, adVariations } from '../src/lib/db/schema';
import { eq } from 'drizzle-orm';

async function diagnoseTextAds() {
  console.log('🔍 Diagnosing TEXT Ads in Database\n');

  try {
    // Check old ads table (deprecated but might still be used)
    console.log('📊 Checking OLD ads table (deprecated)...');
    const oldTextAds = await db
      .select()
      .from(ads)
      .where(eq(ads.adType, 'text'))
      .limit(5);

    console.log(`Found ${oldTextAds.length} TEXT ads in old table\n`);

    for (const ad of oldTextAds) {
      console.log(`Ad ID: ${ad.id}`);
      console.log(`  Title: ${ad.title}`);
      console.log(`  Platform: ${ad.platform}`);
      console.log(`  Image URL: ${ad.imageUrl || 'NULL'}`);
      console.log(`  Preview URL: ${ad.previewUrl || 'NULL'}`);
      console.log(`  Has proxy URL: ${ad.imageUrl?.includes('/api/proxy-image') ? '✅ YES' : '❌ NO'}`);
      console.log('---');
    }

    // Check new normalized schema
    console.log('\n📊 Checking NEW ad_creatives table...');
    const textCreatives = await db
      .select()
      .from(adCreatives)
      .where(eq(adCreatives.format, 'TEXT'))
      .limit(5);

    console.log(`Found ${textCreatives.length} TEXT creatives in new table\n`);

    for (const creative of textCreatives) {
      console.log(`Creative ID: ${creative.id}`);
      console.log(`  Advertiser: ${creative.advertiserName}`);
      console.log(`  Format: ${creative.format}`);
      console.log(`  Platform: ${creative.platform}`);
      console.log(`  Preview URL: ${creative.previewUrl || 'NULL'}`);
      console.log(`  Video URL: ${creative.videoUrl || 'NULL'}`);
      console.log(`  Has tpc.googlesyndication URL: ${creative.previewUrl?.includes('tpc.googlesyndication.com') ? '✅ YES' : '❌ NO'}`);

      // Check associated variations
      const variations = await db
        .select()
        .from(adVariations)
        .where(eq(adVariations.creativeId, creative.id))
        .limit(2);

      console.log(`  Variations (${variations.length}):`);
      for (const variation of variations) {
        console.log(`    - Headline: ${variation.headline}`);
        console.log(`      Image URL: ${variation.imageUrl || 'NULL'}`);
        console.log(`      Has proxy URL: ${variation.imageUrl?.includes('/api/proxy-image') ? '✅ YES' : '❌ NO'}`);
      }
      console.log('---');
    }

    // Summary statistics
    console.log('\n📈 Summary Statistics:');

    // Count TEXT ads with and without proxy URLs
    const allOldTextAds = await db
      .select()
      .from(ads)
      .where(eq(ads.adType, 'text'));

    const oldWithProxy = allOldTextAds.filter(ad => ad.imageUrl?.includes('/api/proxy-image')).length;
    const oldWithTpc = allOldTextAds.filter(ad => ad.imageUrl?.includes('tpc.googlesyndication.com')).length;

    console.log(`\nOLD ads table (deprecated):`);
    console.log(`  Total TEXT ads: ${allOldTextAds.length}`);
    console.log(`  With proxy URL: ${oldWithProxy}`);
    console.log(`  With direct TPC URL: ${oldWithTpc}`);
    console.log(`  Without image URL: ${allOldTextAds.filter(ad => !ad.imageUrl).length}`);

    // Count TEXT creatives
    const allTextCreatives = await db
      .select()
      .from(adCreatives)
      .where(eq(adCreatives.format, 'TEXT'));

    const creativesWithTpc = allTextCreatives.filter(c => c.previewUrl?.includes('tpc.googlesyndication.com')).length;

    console.log(`\nNEW ad_creatives table:`);
    console.log(`  Total TEXT creatives: ${allTextCreatives.length}`);
    console.log(`  With TPC preview URL: ${creativesWithTpc}`);
    console.log(`  Without preview URL: ${allTextCreatives.filter(c => !c.previewUrl).length}`);

    // Check variations with proxy URLs
    const allVariations = await db
      .select({
        variation: adVariations,
        creative: adCreatives
      })
      .from(adVariations)
      .innerJoin(adCreatives, eq(adVariations.creativeId, adCreatives.id))
      .where(eq(adCreatives.format, 'TEXT'));

    const variationsWithProxy = allVariations.filter(v => v.variation.imageUrl?.includes('/api/proxy-image')).length;
    const variationsWithTpc = allVariations.filter(v => v.variation.imageUrl?.includes('tpc.googlesyndication.com')).length;

    console.log(`\nVariations for TEXT creatives:`);
    console.log(`  Total variations: ${allVariations.length}`);
    console.log(`  With proxy URL: ${variationsWithProxy}`);
    console.log(`  With direct TPC URL: ${variationsWithTpc}`);
    console.log(`  Without image URL: ${allVariations.filter(v => !v.variation.imageUrl).length}`);

    // Recommendations
    console.log('\n💡 Recommendations:');
    if (oldWithTpc > 0 || variationsWithTpc > 0) {
      console.log('  ⚠️  Found ads with direct TPC URLs (not proxied)');
      console.log('  → Need to re-scrape or update these ads to use proxy URLs');
    }
    if (variationsWithProxy === 0 && allVariations.length > 0) {
      console.log('  ⚠️  No variations are using proxy URLs');
      console.log('  → The transformer might not be applying proxy URLs correctly');
    }
    if (oldWithProxy > 0 || variationsWithProxy > 0) {
      console.log('  ✅ Some ads are already using proxy URLs');
      console.log('  → Check if these display correctly in the UI');
    }

  } catch (error) {
    console.error('❌ Error diagnosing TEXT ads:', error);
  } finally {
    process.exit(0);
  }
}

// Run the diagnostic
diagnoseTextAds().catch(console.error);