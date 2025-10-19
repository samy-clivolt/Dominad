#!/usr/bin/env tsx
/**
 * Script to check the current state of image URLs in the database
 */

import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../src/lib/db/schema';

config({ path: '.env.local' });

const connectionString = process.env.DATABASE_URL!;
const sql = postgres(connectionString, { max: 1 });
const db = drizzle(sql, { schema });

async function checkImageUrls() {
  console.log('Checking image URLs in ad_variations table...\n');

  try {
    // Get all variations with image URLs
    const variations = await db.query.adVariations.findMany({
      columns: {
        id: true,
        imageUrl: true,
        creativeId: true,
      },
      where: (adVariations, { isNotNull }) => isNotNull(adVariations.imageUrl),
    });

    console.log(`Found ${variations.length} variations with image URLs\n`);

    // Categorize URLs
    const urlsByDomain: Record<string, number> = {};
    const proxiedUrls: string[] = [];
    const tpcGoogleUrls: string[] = [];
    const apifyUrls: string[] = [];
    const otherUrls: string[] = [];

    for (const variation of variations) {
      const imageUrl = variation.imageUrl;
      if (!imageUrl) continue;

      // Check if already proxied
      if (imageUrl.startsWith('/api/proxy-image')) {
        proxiedUrls.push(variation.id);
        continue;
      }

      try {
        const url = new URL(imageUrl);
        const domain = url.hostname;

        // Count by domain
        urlsByDomain[domain] = (urlsByDomain[domain] || 0) + 1;

        // Categorize
        if (domain.includes('tpc.googlesyndication.com') || domain.includes('encrypted-tbn')) {
          tpcGoogleUrls.push(variation.id);
        } else if (domain.includes('api.apify.com')) {
          apifyUrls.push(variation.id);
        } else {
          otherUrls.push(variation.id);
        }
      } catch (e) {
        // Not a valid URL, might be a data URI or something else
        console.log(`Invalid URL format for variation ${variation.id}: ${imageUrl.substring(0, 50)}...`);
      }
    }

    // Report findings
    console.log('=== URL Analysis ===');
    console.log(`Already proxied: ${proxiedUrls.length}`);
    console.log(`Google TPC URLs (need proxy): ${tpcGoogleUrls.length}`);
    console.log(`Apify URLs (need proxy): ${apifyUrls.length}`);
    console.log(`Other URLs: ${otherUrls.length}`);
    console.log('');

    console.log('=== URLs by Domain ===');
    const sortedDomains = Object.entries(urlsByDomain)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    for (const [domain, count] of sortedDomains) {
      console.log(`${domain}: ${count}`);
    }

    // Show samples
    if (tpcGoogleUrls.length > 0) {
      console.log('\n=== Sample Google TPC URLs (first 3) ===');
      const samples = await db.query.adVariations.findMany({
        where: (adVariations, { inArray }) => inArray(adVariations.id, tpcGoogleUrls.slice(0, 3)),
      });

      samples.forEach((v, i) => {
        console.log(`${i + 1}. ${v.id}:`);
        console.log(`   ${v.imageUrl}`);
      });
    }

    if (apifyUrls.length > 0) {
      console.log('\n=== Sample Apify URLs (first 3) ===');
      const samples = await db.query.adVariations.findMany({
        where: (adVariations, { inArray }) => inArray(adVariations.id, apifyUrls.slice(0, 3)),
      });

      samples.forEach((v, i) => {
        console.log(`${i + 1}. ${v.id}:`);
        console.log(`   ${v.imageUrl}`);
      });
    }

    console.log('\n=== Summary ===');
    const totalNeedingProxy = tpcGoogleUrls.length + apifyUrls.length;
    if (totalNeedingProxy > 0) {
      console.log(`⚠️  ${totalNeedingProxy} URLs need to be updated to use the proxy endpoint.`);
      console.log('Run the migration script to update these URLs.');
    } else {
      console.log('✅ All image URLs are properly configured!');
    }

  } catch (error) {
    console.error('Error checking image URLs:', error);
    process.exit(1);
  } finally {
    await sql.end();
    process.exit(0);
  }
}

// Run the check
checkImageUrls().catch(console.error);