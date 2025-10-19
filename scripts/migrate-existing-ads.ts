/**
 * Migration Script: Migrate Existing Ads to Normalized Schema
 *
 * This script migrates existing ads from the deprecated `ads` table
 * to the new normalized schema (ad_creatives, ad_variations, ad_region_stats).
 *
 * Run with: pnpm tsx scripts/migrate-existing-ads.ts
 */

import { db } from '../src/lib/db/client';
import { ads } from '../src/lib/db/schema';
import * as creativesRepo from '../src/lib/db/repositories/ad-creatives';
import * as variationsRepo from '../src/lib/db/repositories/ad-variations';
import * as regionStatsRepo from '../src/lib/db/repositories/ad-region-stats';
import { generateVariationHash } from '../src/lib/dashboard/creative-utils';
import { nanoid } from 'nanoid';

async function migrateExistingAds() {
  console.log('🚀 Starting migration of existing ads to normalized schema...\n');

  try {
    // 1. Fetch all existing ads
    const existingAds = await db.select().from(ads);

    console.log(`📊 Found ${existingAds.length} existing ads to migrate\n`);

    if (existingAds.length === 0) {
      console.log('✅ No ads to migrate. Exiting.');
      return;
    }

    // 2. Group ads by creative ID (extract from compound ID)
    const creativeGroups = new Map<string, typeof existingAds>();

    for (const ad of existingAds) {
      // Extract creative ID from compound ID
      // Format could be: "CR123-v0" or just "CR123" or a nanoid
      // We'll try to extract the CR prefix, otherwise use the full ID
      let creativeId: string;

      if (ad.id.includes('-v')) {
        // Compound ID like "CR123-v0"
        creativeId = ad.id.split('-v')[0];
      } else if (ad.id.startsWith('CR')) {
        // Already a creative ID
        creativeId = ad.id;
      } else {
        // Likely a nanoid - use the full ID as creative ID
        creativeId = ad.id;
      }

      if (!creativeGroups.has(creativeId)) {
        creativeGroups.set(creativeId, []);
      }
      creativeGroups.get(creativeId)!.push(ad);
    }

    console.log(`🔍 Grouped ads into ${creativeGroups.size} unique creatives\n`);

    // 3. Migrate each creative group
    let migratedCount = 0;
    let totalVariations = 0;
    let totalRegionStats = 0;

    for (const [creativeId, adGroup] of creativeGroups) {
      console.log(`📝 Migrating creative ${creativeId} (${adGroup.length} variations)...`);

      try {
        // Use first ad for creative-level data
        const firstAd = adGroup[0];

        // Create creative
        const creative = await creativesRepo.upsertCreative({
          id: creativeId,
          competitorId: firstAd.competitorId,
          advertiserId: firstAd.competitorId, // Fallback - no advertiser ID in old schema
          advertiserName: '', // Not available in old data
          format: firstAd.adType.toUpperCase() === 'VIDEO' ? 'VIDEO' : firstAd.adType.toUpperCase(),
          platform: firstAd.platform,
          previewUrl: firstAd.previewUrl || '',
          videoUrl: firstAd.videoUrl || undefined,
          adType: firstAd.adType,
          firstSeenDate: firstAd.firstSeenDate,
          lastSeenDate: firstAd.lastSeenDate,
          detectedDate: firstAd.detectedDate,
          status: firstAd.status,
          impressionsLowerBound: firstAd.impressionsLowerBound || undefined,
          impressionsUpperBound: firstAd.impressionsUpperBound || undefined,
          regions: firstAd.regions || [],
        });

        console.log(`  ✓ Created creative: ${creative.id}`);

        // Create variations from each ad in group
        for (const ad of adGroup) {
          const variationHash = generateVariationHash(ad.title, ad.description);

          await variationsRepo.upsertVariation({
            id: `${creativeId}-${variationHash}`,
            creativeId: creativeId,
            headline: ad.title,
            description: ad.description,
            clickThroughUrl: ad.clickThroughUrl || undefined,
            imageUrl: ad.imageUrl || undefined,
            targetKeywords: ad.targetKeywords || [],
            firstSeenDate: ad.firstSeenDate,
            lastSeenDate: ad.lastSeenDate,
            status: ad.status,
          });

          totalVariations++;
        }

        console.log(`  ✓ Created ${adGroup.length} variation(s)`);

        // Create region stats if available
        // Check if regionStats field exists and is parseable
        if (firstAd.regionStats) {
          try {
            let regionStatsData: any;

            // Parse if it's a JSON string, otherwise use as-is
            if (typeof firstAd.regionStats === 'string') {
              regionStatsData = JSON.parse(firstAd.regionStats);
            } else {
              regionStatsData = firstAd.regionStats;
            }

            if (Array.isArray(regionStatsData) && regionStatsData.length > 0) {
              const stats = regionStatsData.map((stat: any) => ({
                id: nanoid(),
                creativeId: creativeId,
                regionCode: stat.regionCode || 'UNKNOWN',
                regionName: stat.regionName || 'Unknown',
                firstShown: stat.firstShown || firstAd.firstSeenDate,
                lastShown: stat.lastShown || firstAd.lastSeenDate,
                impressionsLowerBound: stat.impressions?.lowerBound || undefined,
                impressionsUpperBound: stat.impressions?.upperBound || undefined,
                snapshotDate: firstAd.createdAt, // Use original creation date as snapshot date
                surfaceStats: stat.surfaceServingStats
                  ? JSON.stringify(stat.surfaceServingStats)
                  : undefined,
              }));

              await regionStatsRepo.insertBatch(stats);
              totalRegionStats += stats.length;

              console.log(`  ✓ Created ${stats.length} region stat(s)`);
            } else {
              console.log(`  ⚠ No region stats data available`);
            }
          } catch (error) {
            console.error(`  ✗ Error parsing region stats:`, error);
          }
        } else {
          console.log(`  ⚠ No region stats field in ad`);
        }

        migratedCount++;
        console.log(`  ✅ Completed migration for creative ${creativeId}\n`);
      } catch (error) {
        console.error(`  ✗ Error migrating creative ${creativeId}:`, error);
        console.error(`  Continuing with next creative...\n`);
      }
    }

    console.log('\n═══════════════════════════════════════════════');
    console.log('✅ Migration completed successfully!');
    console.log('═══════════════════════════════════════════════');
    console.log(`📊 Summary:`);
    console.log(`   - Creatives migrated: ${migratedCount}/${creativeGroups.size}`);
    console.log(`   - Variations created: ${totalVariations}`);
    console.log(`   - Region stats created: ${totalRegionStats}`);
    console.log('═══════════════════════════════════════════════\n');

    console.log('ℹ️  Note: The old `ads` table has been kept for safety.');
    console.log('   You can verify the migration and drop it later if needed.\n');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run migration
migrateExistingAds()
  .then(() => {
    console.log('🎉 Migration script finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Migration script failed:', error);
    process.exit(1);
  });
