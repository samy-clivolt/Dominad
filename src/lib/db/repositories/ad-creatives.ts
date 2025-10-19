import { db } from "@/lib/db/client";
import { adCreatives, adVariations, adRegionStats, type AdCreative, type NewAdCreative, type AdVariation, type AdRegionStat } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";

/**
 * Upsert a creative by Apify creative ID
 * Updates if exists, creates if new
 * Uses atomic INSERT ... ON CONFLICT ... DO UPDATE to prevent race conditions
 */
export const upsertCreative = async (data: NewAdCreative): Promise<AdCreative> => {
  const result = await db
    .insert(adCreatives)
    .values(data)
    .onConflictDoUpdate({
      target: adCreatives.id,
      set: {
        ...data,
        updatedAt: new Date(),
      },
    })
    .returning();

  return result[0];
};

/**
 * Get creatives by competitor ID
 * Used for displaying ads timeline
 */
export const getByCompetitorId = async (competitorId: string): Promise<AdCreative[]> => {
  return db
    .select()
    .from(adCreatives)
    .where(eq(adCreatives.competitorId, competitorId))
    .orderBy(desc(adCreatives.detectedDate));
};

/**
 * Get the most recent detected date for a competitor's ads
 * Returns the latest detectedDate from ad_creatives table
 * Used for displaying "Last Scan" metric
 */
export const getMostRecentDetectedDate = async (competitorId: string): Promise<string | null> => {
  const creatives = await getByCompetitorId(competitorId);
  return creatives.length > 0 ? creatives[0].detectedDate : null;
};

/**
 * Get a creative by Apify creative ID
 * Used for deduplication
 */
export const getByCreativeId = async (creativeId: string): Promise<AdCreative | undefined> => {
  const results = await db
    .select()
    .from(adCreatives)
    .where(eq(adCreatives.id, creativeId))
    .limit(1);

  return results[0];
};

/**
 * Find potential duplicates based on advertiser ID and format
 * Used for detecting similar creatives
 */
export const findDuplicates = async (advertiserId: string, format: string): Promise<AdCreative[]> => {
  return db
    .select()
    .from(adCreatives)
    .where(
      and(
        eq(adCreatives.advertiserId, advertiserId),
        eq(adCreatives.format, format)
      )
    );
};

/**
 * Update creative status (Active → Paused → Removed)
 */
export const updateStatus = async (creativeId: string, status: string): Promise<AdCreative | undefined> => {
  const updated = await db
    .update(adCreatives)
    .set({
      status,
      updatedAt: new Date(),
    })
    .where(eq(adCreatives.id, creativeId))
    .returning();

  return updated[0];
};

/**
 * Aggregated view for UI consumption
 */
export type CreativeWithDetails = AdCreative & {
  variations: AdVariation[];
  latestRegionStats: AdRegionStat[];
};

/**
 * Get creatives with their variations and latest region stats
 * Returns denormalized structure for UI consumption
 */
export const getCreativesWithDetails = async (
  competitorId: string
): Promise<CreativeWithDetails[]> => {
  const creatives = await getByCompetitorId(competitorId);

  const creativesWithDetails: CreativeWithDetails[] = [];

  for (const creative of creatives) {
    // Get variations for this creative
    const variations = await db
      .select()
      .from(adVariations)
      .where(eq(adVariations.creativeId, creative.id))
      .orderBy(desc(adVariations.firstSeenDate));

    // Get latest region stats (most recent snapshot for each region)
    const latestRegionStats = await db
      .select()
      .from(adRegionStats)
      .where(eq(adRegionStats.creativeId, creative.id))
      .orderBy(desc(adRegionStats.snapshotDate));

    // Deduplicate by region code (keep only latest snapshot per region)
    const regionStatsMap = new Map<string, AdRegionStat>();
    for (const stat of latestRegionStats) {
      if (!regionStatsMap.has(stat.regionCode)) {
        regionStatsMap.set(stat.regionCode, stat);
      }
    }

    creativesWithDetails.push({
      ...creative,
      variations,
      latestRegionStats: Array.from(regionStatsMap.values()),
    });
  }

  return creativesWithDetails;
};

/**
 * Get a single creative with its details
 */
export const getCreativeWithDetails = async (
  creativeId: string
): Promise<CreativeWithDetails | undefined> => {
  const creative = await getByCreativeId(creativeId);

  if (!creative) {
    return undefined;
  }

  // Get variations for this creative
  const variations = await db
    .select()
    .from(adVariations)
    .where(eq(adVariations.creativeId, creative.id))
    .orderBy(desc(adVariations.firstSeenDate));

  // Get latest region stats (most recent snapshot for each region)
  const latestRegionStats = await db
    .select()
    .from(adRegionStats)
    .where(eq(adRegionStats.creativeId, creative.id))
    .orderBy(desc(adRegionStats.snapshotDate));

  // Deduplicate by region code (keep only latest snapshot per region)
  const regionStatsMap = new Map<string, AdRegionStat>();
  for (const stat of latestRegionStats) {
    if (!regionStatsMap.has(stat.regionCode)) {
      regionStatsMap.set(stat.regionCode, stat);
    }
  }

  return {
    ...creative,
    variations,
    latestRegionStats: Array.from(regionStatsMap.values()),
  };
};
