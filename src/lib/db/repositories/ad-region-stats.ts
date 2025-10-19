import { db } from "@/lib/db/client";
import { adRegionStats, type AdRegionStat, type NewAdRegionStat } from "@/lib/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

/**
 * Upsert region stats for a creative
 * Creates new snapshot for time-series tracking
 * Note: This always creates a new record (snapshot) for historical tracking
 */
export const upsertRegionStats = async (data: NewAdRegionStat): Promise<AdRegionStat> => {
  const dataWithId = {
    ...data,
    id: data.id || nanoid(),
  };

  const inserted = await db
    .insert(adRegionStats)
    .values(dataWithId)
    .returning();

  return inserted[0];
};

/**
 * Get latest region stats for a creative
 * Returns the most recent snapshot for each region
 */
export const getLatestByCreativeId = async (creativeId: string): Promise<AdRegionStat[]> => {
  const allStats = await db
    .select()
    .from(adRegionStats)
    .where(eq(adRegionStats.creativeId, creativeId))
    .orderBy(desc(adRegionStats.snapshotDate));

  // Deduplicate by region code - keep only the latest snapshot per region
  const latestStatsMap = new Map<string, AdRegionStat>();

  for (const stat of allStats) {
    if (!latestStatsMap.has(stat.regionCode)) {
      latestStatsMap.set(stat.regionCode, stat);
    }
  }

  return Array.from(latestStatsMap.values());
};

/**
 * Get historical stats for time-series analysis
 * Returns all snapshots within the date range for a specific creative and region
 */
export const getHistoricalStats = async (
  creativeId: string,
  regionCode: string,
  startDate: string,
  endDate: string
): Promise<AdRegionStat[]> => {
  return db
    .select()
    .from(adRegionStats)
    .where(
      and(
        eq(adRegionStats.creativeId, creativeId),
        eq(adRegionStats.regionCode, regionCode),
        gte(adRegionStats.snapshotDate, startDate),
        lte(adRegionStats.snapshotDate, endDate)
      )
    )
    .orderBy(desc(adRegionStats.snapshotDate));
};

/**
 * Batch insert region stats snapshots
 * More efficient for inserting multiple snapshots at once
 */
export const insertBatch = async (stats: NewAdRegionStat[]): Promise<AdRegionStat[]> => {
  if (stats.length === 0) {
    return [];
  }

  // Ensure all stats have IDs
  const statsWithIds = stats.map((stat) => ({
    ...stat,
    id: stat.id || nanoid(),
  }));

  const inserted = await db
    .insert(adRegionStats)
    .values(statsWithIds)
    .returning();

  return inserted;
};

/**
 * Get all region stats for a creative (all snapshots)
 * Used for historical analysis and trend detection
 */
export const getAllByCreativeId = async (creativeId: string): Promise<AdRegionStat[]> => {
  return db
    .select()
    .from(adRegionStats)
    .where(eq(adRegionStats.creativeId, creativeId))
    .orderBy(desc(adRegionStats.snapshotDate));
};

/**
 * Get stats by region code across all creatives
 * Useful for regional analysis
 */
export const getByRegionCode = async (regionCode: string): Promise<AdRegionStat[]> => {
  return db
    .select()
    .from(adRegionStats)
    .where(eq(adRegionStats.regionCode, regionCode))
    .orderBy(desc(adRegionStats.snapshotDate));
};

/**
 * Get the most recent snapshot date for a creative
 * Useful for determining when to create new snapshots
 */
export const getLatestSnapshotDate = async (creativeId: string): Promise<string | null> => {
  const latest = await db
    .select()
    .from(adRegionStats)
    .where(eq(adRegionStats.creativeId, creativeId))
    .orderBy(desc(adRegionStats.snapshotDate))
    .limit(1);

  return latest[0]?.snapshotDate || null;
};
