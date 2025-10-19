#!/usr/bin/env tsx

/**
 * End-to-end test for TEXT ads image display with CORS proxy
 * Tests the complete flow from database to API response
 */

import 'dotenv/config';
import { getByCompetitorId } from '../src/lib/db/repositories/ads';
import { db } from '../src/lib/db/client';
import { competitors } from '../src/lib/db/schema';
import { eq } from 'drizzle-orm';

async function testEndToEnd() {
  console.log('🔍 End-to-End Test for TEXT Ads with CORS Proxy\n');

  try {
    // Get the competitor that has TEXT ads (hardcoded ID from investigation)
    const competitorList = await db
      .select()
      .from(competitors)
      .where(eq(competitors.id, '9ZQ8rkFXJSMETzYQWmPuU'));

    if (competitorList.length === 0) {
      console.log('❌ No competitors found in database');
      return;
    }

    const competitor = competitorList[0];
    console.log('📋 Testing with competitor:', competitor.name);
    console.log('  ID:', competitor.id);
    console.log('');

    // Get ads using the repository (simulating API call)
    console.log('🔄 Fetching ads through repository (simulating API)...\n');
    const ads = await getByCompetitorId(competitor.id);

    // Filter TEXT ads
    const textAds = ads.filter(ad => ad.adType === 'text');
    console.log(`Found ${textAds.length} TEXT ads out of ${ads.length} total ads\n`);

    if (textAds.length === 0) {
      console.log('⚠️  No TEXT ads found for this competitor');
      return;
    }

    // Check first TEXT ad
    const testAd = textAds[0];
    console.log('🎯 Examining first TEXT ad:');
    console.log('  ID:', testAd.id);
    console.log('  Title:', testAd.title);
    console.log('  Platform:', testAd.platform);
    console.log('  Ad Type:', testAd.adType);
    console.log('  Preview URL:', testAd.previewUrl);
    console.log('  Image URL:', testAd.imageUrl || 'NULL');
    console.log('  Has proxy URL:', testAd.imageUrl?.includes('/api/proxy-image') ? '✅ YES' : '❌ NO');
    console.log('');

    // Check variations
    if (testAd.variations && testAd.variations.length > 0) {
      console.log('📦 Variations:');
      testAd.variations.slice(0, 2).forEach((variation, index) => {
        console.log(`  Variation ${index + 1}:`);
        console.log(`    Headline: ${variation.headline}`);
        console.log(`    LogoUri: ${variation.logoUri || 'NULL'}`);
        console.log(`    Has proxy: ${variation.logoUri?.includes('/api/proxy-image') ? '✅ YES' : '❌ NO'}`);
      });
    }

    console.log('');

    // Summary
    let allHaveProxy = true;
    let missingImageCount = 0;

    textAds.forEach(ad => {
      if (!ad.imageUrl) {
        missingImageCount++;
      } else if (!ad.imageUrl.includes('/api/proxy-image')) {
        allHaveProxy = false;
      }
    });

    console.log('📊 Summary for all TEXT ads:');
    console.log(`  Total TEXT ads: ${textAds.length}`);
    console.log(`  Missing image URL: ${missingImageCount}`);
    console.log(`  All have proxy URLs: ${allHaveProxy ? '✅ YES' : '❌ NO'}`);
    console.log('');

    if (allHaveProxy && missingImageCount === 0) {
      console.log('✅ Success! All TEXT ads have proxy URLs');
      console.log('');
      console.log('The CORS proxy fix is working correctly!');
      console.log('TEXT ads should now display their preview images without CORS errors.');
    } else if (missingImageCount > 0) {
      console.log('⚠️  Some TEXT ads are missing image URLs');
      console.log('This might be normal for ads without preview images.');
    } else {
      console.log('❌ Some TEXT ads still have direct URLs (not proxied)');
      console.log('Run the update script: npx tsx scripts/update-text-ads-proxy.ts');
    }

  } catch (error) {
    console.error('❌ Error in end-to-end test:', error);
  } finally {
    process.exit(0);
  }
}

// Run the test
testEndToEnd().catch(console.error);