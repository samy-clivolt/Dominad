/**
 * Script de nettoyage des ads existantes dans la base de données
 *
 * Ce script :
 * 1. Identifie les variations avec des headlines invalides
 * 2. Supprime les variations sans headline valide
 * 3. Supprime les creatives orphelines (sans variations)
 * 4. Affiche des statistiques
 *
 * Usage: pnpm tsx scripts/cleanup-existing-ads.ts
 */

import * as dotenv from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env file
dotenv.config({ path: resolve(__dirname, '../.env') });

import { db } from '../src/lib/db/client';
import { adVariations, adCreatives } from '../src/lib/db/schema';
import { eq, or, sql, and, inArray } from 'drizzle-orm';

async function cleanupExistingAds() {
  console.log('🧹 Starting cleanup of existing ads...\n');

  try {
    // 1. Identifier les variations avec des headlines invalides
    console.log('📊 Analyzing current data...');

    const invalidVariations = await db
      .select({
        id: adVariations.id,
        creativeId: adVariations.creativeId,
        headline: adVariations.headline,
      })
      .from(adVariations)
      .where(
        or(
          eq(adVariations.headline, 'Untitled Ad'),
          eq(adVariations.headline, ''),
        )
      );

    console.log(`Found ${invalidVariations.length} variations with invalid headlines`);

    if (invalidVariations.length > 0) {
      console.log('\nSample of invalid variations:');
      invalidVariations.slice(0, 5).forEach(v => {
        console.log(`  - Variation ${v.id}: headline="${v.headline}"`);
      });
    }

    // 2. Identifier les creatives IMAGE sans imageUrl correct
    const imageAdsWithoutUrl = await db
      .select({
        creativeId: adCreatives.id,
        format: adCreatives.format,
        previewUrl: adCreatives.previewUrl,
        variationId: adVariations.id,
        imageUrl: adVariations.imageUrl,
      })
      .from(adCreatives)
      .innerJoin(adVariations, eq(adVariations.creativeId, adCreatives.id))
      .where(
        and(
          eq(adCreatives.format, 'IMAGE'),
          or(
            eq(adVariations.imageUrl, ''),
            sql`${adVariations.imageUrl} IS NULL`
          )
        )
      );

    console.log(`\nFound ${imageAdsWithoutUrl.length} IMAGE ad variations without imageUrl`);

    // 3. Demander confirmation avant de supprimer
    if (invalidVariations.length > 0) {
      console.log('\n⚠️  WARNING: About to delete data!');
      console.log(`This will delete ${invalidVariations.length} variations with invalid headlines`);
      console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...');

      await new Promise(resolve => setTimeout(resolve, 5000));

      // Supprimer les variations invalides
      const variationIdsToDelete = invalidVariations.map(v => v.id);

      if (variationIdsToDelete.length > 0) {
        await db
          .delete(adVariations)
          .where(inArray(adVariations.id, variationIdsToDelete));

        console.log(`✅ Deleted ${variationIdsToDelete.length} invalid variations`);
      }

      // 4. Identifier et supprimer les creatives orphelines
      const orphanedCreatives = await db
        .select({
          id: adCreatives.id,
          advertiserName: adCreatives.advertiserName,
        })
        .from(adCreatives)
        .leftJoin(adVariations, eq(adVariations.creativeId, adCreatives.id))
        .where(sql`${adVariations.id} IS NULL`);

      if (orphanedCreatives.length > 0) {
        console.log(`\nFound ${orphanedCreatives.length} creatives without variations`);

        const creativeIdsToDelete = orphanedCreatives.map(c => c.id);

        await db
          .delete(adCreatives)
          .where(inArray(adCreatives.id, creativeIdsToDelete));

        console.log(`✅ Deleted ${creativeIdsToDelete.length} orphaned creatives`);
      }
    }

    // 5. Afficher les statistiques finales
    console.log('\n📈 Final statistics:');

    const totalCreatives = await db
      .select({ count: sql<number>`count(*)` })
      .from(adCreatives);

    const totalVariations = await db
      .select({ count: sql<number>`count(*)` })
      .from(adVariations);

    const imageAdsCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(adCreatives)
      .where(eq(adCreatives.format, 'IMAGE'));

    console.log(`  - Total creatives: ${totalCreatives[0].count}`);
    console.log(`  - Total variations: ${totalVariations[0].count}`);
    console.log(`  - IMAGE format ads: ${imageAdsCount[0].count}`);

    console.log('\n✨ Cleanup completed successfully!');

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  }
}

// Execute if running directly
if (require.main === module) {
  cleanupExistingAds()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { cleanupExistingAds };