#!/usr/bin/env tsx
/**
 * Migration script to update existing image URLs in ad_variations table
 * to use the proxy endpoint for CORS-restricted domains
 */

import { db } from '@/lib/db/client';
import { adVariations } from '@/lib/db/schema';
import { shouldProxyUrl, generateProxyUrl } from '@/lib/dashboard/image-proxy-utils';
import { sql } from 'drizzle-orm';

async function checkAndUpdateImageUrls() {
  console.log('Starting image URL migration to proxy endpoint...\n');

  try {
    // First, let's check how many variations have image URLs
    const allVariations = await db
      .select({
        id: adVariations.id,
        imageUrl: adVariations.imageUrl,
      })
      .from(adVariations)
      .where(sql`${adVariations.imageUrl} IS NOT NULL`);

    console.log(`Found ${allVariations.length} variations with image URLs\n`);

    // Categorize URLs
    const urlsNeedingProxy: Array<{ id: string; originalUrl: string; newUrl: string }> = [];
    const urlsAlreadyProxied: string[] = [];
    const urlsNotNeedingProxy: string[] = [];

    for (const variation of allVariations) {
      const imageUrl = variation.imageUrl;
      if (!imageUrl) continue;

      // Check if already proxied
      if (imageUrl.startsWith('/api/proxy-image')) {
        urlsAlreadyProxied.push(variation.id);
        continue;
      }

      // Check if needs proxy
      if (shouldProxyUrl(imageUrl)) {
        const newUrl = generateProxyUrl(imageUrl);
        urlsNeedingProxy.push({
          id: variation.id,
          originalUrl: imageUrl,
          newUrl: newUrl,
        });
      } else {
        urlsNotNeedingProxy.push(variation.id);
      }
    }

    // Report findings
    console.log('=== URL Analysis ===');
    console.log(`URLs needing proxy: ${urlsNeedingProxy.length}`);
    console.log(`URLs already proxied: ${urlsAlreadyProxied.length}`);
    console.log(`URLs not needing proxy: ${urlsNotNeedingProxy.length}`);
    console.log('');

    if (urlsNeedingProxy.length === 0) {
      console.log('✅ No URLs need to be updated. All image URLs are already properly configured.');
      return;
    }

    // Show sample of URLs that will be updated
    console.log('=== Sample URLs to be updated (first 5) ===');
    urlsNeedingProxy.slice(0, 5).forEach((item, index) => {
      console.log(`\n${index + 1}. Variation ID: ${item.id}`);
      console.log(`   Original: ${item.originalUrl}`);
      console.log(`   New:      ${item.newUrl}`);
    });

    // Ask for confirmation
    console.log('\n=== Migration Ready ===');
    console.log(`This will update ${urlsNeedingProxy.length} image URLs to use the proxy endpoint.`);
    console.log('\nPress Ctrl+C to cancel, or wait 5 seconds to proceed...');

    await new Promise(resolve => setTimeout(resolve, 5000));

    console.log('\nStarting migration...\n');

    // Update URLs in batches
    const batchSize = 50;
    let updated = 0;

    for (let i = 0; i < urlsNeedingProxy.length; i += batchSize) {
      const batch = urlsNeedingProxy.slice(i, i + batchSize);

      // Update each item in the batch
      for (const item of batch) {
        await db
          .update(adVariations)
          .set({ imageUrl: item.newUrl })
          .where(sql`${adVariations.id} = ${item.id}`);

        updated++;
      }

      console.log(`Updated ${updated}/${urlsNeedingProxy.length} variations...`);
    }

    console.log('\n✅ Migration completed successfully!');
    console.log(`Updated ${updated} image URLs to use proxy endpoint.`);

    // Verify the update
    console.log('\n=== Verification ===');
    const verifyCheck = await db
      .select({
        id: adVariations.id,
        imageUrl: adVariations.imageUrl,
      })
      .from(adVariations)
      .where(sql`${adVariations.imageUrl} LIKE '/api/proxy-image%'`);

    console.log(`Total variations with proxied URLs: ${verifyCheck.length}`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

// Run the migration
checkAndUpdateImageUrls().catch(console.error);