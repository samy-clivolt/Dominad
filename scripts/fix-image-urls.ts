/**
 * Script pour corriger les URLs d'images des ads IMAGE existantes
 *
 * Ce script met à jour les variations des ads IMAGE pour utiliser
 * le previewUrl du creative comme imageUrl de la variation
 *
 * Usage: pnpm tsx scripts/fix-image-urls.ts
 */

import * as dotenv from 'dotenv';
import { resolve } from 'path';

// Load environment variables from .env file
dotenv.config({ path: resolve(__dirname, '../.env') });

import { db } from '../src/lib/db/client';
import { adVariations, adCreatives } from '../src/lib/db/schema';
import { eq, and, or, sql } from 'drizzle-orm';

async function fixImageUrls() {
  console.log('🔧 Starting IMAGE ads URL fix...\n');

  try {
    // 1. Trouver toutes les ads IMAGE avec des variations sans imageUrl
    console.log('🔍 Finding IMAGE ads with missing imageUrl in variations...');

    const imageAdsToFix = await db
      .select({
        creativeId: adCreatives.id,
        previewUrl: adCreatives.previewUrl,
        variationId: adVariations.id,
        currentImageUrl: adVariations.imageUrl,
        headline: adVariations.headline,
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

    console.log(`Found ${imageAdsToFix.length} IMAGE ad variations to fix\n`);

    if (imageAdsToFix.length === 0) {
      console.log('✅ No IMAGE ads need fixing!');
      return;
    }

    // 2. Grouper par creative pour afficher les informations
    const groupedByCreative = imageAdsToFix.reduce((acc, item) => {
      if (!acc[item.creativeId]) {
        acc[item.creativeId] = {
          previewUrl: item.previewUrl,
          variations: [],
        };
      }
      acc[item.creativeId].variations.push({
        id: item.variationId,
        headline: item.headline,
      });
      return acc;
    }, {} as Record<string, { previewUrl: string; variations: Array<{ id: string; headline: string }> }>);

    console.log('📋 IMAGE ads to update:');
    Object.entries(groupedByCreative).slice(0, 5).forEach(([creativeId, data]) => {
      console.log(`\nCreative: ${creativeId}`);
      console.log(`  Preview URL: ${data.previewUrl}`);
      console.log(`  Variations to update: ${data.variations.length}`);
      data.variations.slice(0, 2).forEach(v => {
        console.log(`    - ${v.headline}`);
      });
    });

    // 3. Demander confirmation
    console.log('\n⚠️  About to update imageUrl for variations');
    console.log(`This will update ${imageAdsToFix.length} variation records`);
    console.log('Press Ctrl+C to cancel, or wait 3 seconds to continue...');

    await new Promise(resolve => setTimeout(resolve, 3000));

    // 4. Mettre à jour les variations
    console.log('\n🔄 Updating variations...');

    let updatedCount = 0;
    for (const [creativeId, data] of Object.entries(groupedByCreative)) {
      if (data.previewUrl) {
        // Mettre à jour toutes les variations de ce creative
        for (const variation of data.variations) {
          await db
            .update(adVariations)
            .set({ imageUrl: data.previewUrl })
            .where(eq(adVariations.id, variation.id));

          updatedCount++;
        }
      }
    }

    console.log(`✅ Updated ${updatedCount} variations with correct imageUrl`);

    // 5. Vérifier le résultat
    const stillMissing = await db
      .select({ count: sql<number>`count(*)` })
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

    console.log(`\n📊 Final check: ${stillMissing[0].count} IMAGE variations still without imageUrl`);

    console.log('\n✨ Image URL fix completed!');

  } catch (error) {
    console.error('❌ Error during fix:', error);
    process.exit(1);
  }
}

// Execute if running directly
if (require.main === module) {
  fixImageUrls()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { fixImageUrls };