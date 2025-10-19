#!/usr/bin/env tsx

import 'dotenv/config';
import { db } from '../src/lib/db/client';
import { adCreatives, competitors } from '../src/lib/db/schema';
import { eq, and } from 'drizzle-orm';

async function checkNikeAds() {
  console.log('Checking Nike ads...\n');

  // Find Nike competitor
  const nike = await db
    .select()
    .from(competitors)
    .where(eq(competitors.name, 'Nike'));

  if (nike.length === 0) {
    console.log('Nike competitor not found');
    return;
  }

  const nikeId = nike[0].id;
  console.log('Nike competitor ID:', nikeId);

  // Get all creatives for Nike
  const allCreatives = await db
    .select()
    .from(adCreatives)
    .where(eq(adCreatives.competitorId, nikeId));

  console.log(`\nTotal creatives: ${allCreatives.length}`);

  // Count by format
  const formatCounts = allCreatives.reduce((acc, c) => {
    acc[c.format] = (acc[c.format] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.log('\nCreatives by format:');
  Object.entries(formatCounts).forEach(([format, count]) => {
    console.log(`  ${format}: ${count}`);
  });

  // Check if TEXT creatives have correct competitor ID
  const textCreatives = await db
    .select()
    .from(adCreatives)
    .where(
      and(
        eq(adCreatives.format, 'TEXT'),
        eq(adCreatives.advertiserName, 'Nike, Inc.')
      )
    );

  console.log(`\nTEXT creatives with advertiserName='Nike, Inc.': ${textCreatives.length}`);

  if (textCreatives.length > 0) {
    console.log('Sample TEXT creative competitor IDs:');
    textCreatives.slice(0, 3).forEach(c => {
      console.log(`  ${c.id}: competitorId=${c.competitorId}`);
    });
  }

  process.exit(0);
}

checkNikeAds().catch(console.error);