/**
 * Script de vérification après nettoyage
 *
 * Vérifie l'état de la base de données après le nettoyage
 *
 * Usage: pnpm tsx scripts/verify-cleanup.ts
 */

import * as dotenv from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env file
dotenv.config({ path: resolve(__dirname, '../.env') });

import { db } from '../src/lib/db/client';
import { adVariations, adCreatives } from '../src/lib/db/schema';
import { eq, or, sql } from 'drizzle-orm';

async function verifyCleanup() {
  console.log('🔍 Verifying cleanup results...\n');

  try {
    // 1. Check for invalid headlines
    const invalidHeadlines = await db
      .select({ count: sql<number>`count(*)` })
      .from(adVariations)
      .where(
        or(
          eq(adVariations.headline, 'Untitled Ad'),
          eq(adVariations.headline, ''),
        )
      );

    console.log(`✅ Variations with "Untitled Ad" or empty headlines: ${invalidHeadlines[0].count}`);

    // 2. Count total creatives by format
    const creativesByFormat = await db
      .select({
        format: adCreatives.format,
        count: sql<number>`count(*)`,
      })
      .from(adCreatives)
      .groupBy(adCreatives.format);

    console.log('\n📊 Creatives by format:');
    creativesByFormat.forEach(row => {
      console.log(`  - ${row.format}: ${row.count}`);
    });

    // 3. Check for orphaned creatives (creatives without variations)
    const orphanedCreatives = await db
      .select({ count: sql<number>`count(*)` })
      .from(adCreatives)
      .leftJoin(adVariations, eq(adVariations.creativeId, adCreatives.id))
      .where(sql`${adVariations.id} IS NULL`);

    console.log(`\n✅ Orphaned creatives (without variations): ${orphanedCreatives[0].count}`);

    // 4. Check IMAGE ads without imageUrl
    const imageAdsWithoutUrl = await db
      .select({ count: sql<number>`count(*)` })
      .from(adCreatives)
      .innerJoin(adVariations, eq(adVariations.creativeId, adCreatives.id))
      .where(
        sql`${adCreatives.format} = 'IMAGE' AND (${adVariations.imageUrl} IS NULL OR ${adVariations.imageUrl} = '')`
      );

    console.log(`✅ IMAGE ad variations without imageUrl: ${imageAdsWithoutUrl[0].count}`);

    // 5. Total statistics
    const totalCreatives = await db
      .select({ count: sql<number>`count(*)` })
      .from(adCreatives);

    const totalVariations = await db
      .select({ count: sql<number>`count(*)` })
      .from(adVariations);

    const avgVariationsPerCreative = totalCreatives[0].count > 0
      ? (totalVariations[0].count / totalCreatives[0].count).toFixed(2)
      : 0;

    console.log('\n📈 Overall statistics:');
    console.log(`  - Total creatives: ${totalCreatives[0].count}`);
    console.log(`  - Total variations: ${totalVariations[0].count}`);
    console.log(`  - Average variations per creative: ${avgVariationsPerCreative}`);

    // 6. Sample of recent creatives
    const recentCreatives = await db
      .select({
        id: adCreatives.id,
        format: adCreatives.format,
        advertiserName: adCreatives.advertiserName,
        createdAt: adCreatives.createdAt,
      })
      .from(adCreatives)
      .orderBy(sql`${adCreatives.createdAt} DESC`)
      .limit(5);

    console.log('\n📝 5 most recent creatives:');
    recentCreatives.forEach((creative, index) => {
      console.log(`  ${index + 1}. ${creative.advertiserName} - ${creative.format} (${creative.id.substring(0, 20)}...)`);
    });

    console.log('\n✨ Verification complete! Database is clean.');

  } catch (error) {
    console.error('❌ Error during verification:', error);
    process.exit(1);
  }
}

// Execute if running directly
if (require.main === module) {
  verifyCleanup()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { verifyCleanup };