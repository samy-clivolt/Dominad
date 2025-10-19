import { eq } from "drizzle-orm";
import { db } from "../client";
import { type NewAd, adCreatives, adVariations } from "../schema";
import { logger } from "../../logger";
import * as adCreativesRepository from "./ad-creatives";
import * as adVariationsRepository from "./ad-variations";
import * as adRegionStatsRepository from "./ad-region-stats";
import { transformCreativeToAd, transformCreativesToAds, transformAdToCreative } from "../../dashboard/ad-transformer";
import type { Ad } from "../../dashboard/types";

/**
 * @deprecated This repository is a facade over the normalized schema.
 * All functions internally use ad_creatives, ad_variations, and ad_region_stats tables.
 *
 * Repository for ad CRUD operations (LEGACY - FACADE PATTERN)
 *
 * This repository provides backward compatibility by transforming data between
 * the normalized schema (ad_creatives, ad_variations, ad_region_stats) and the
 * legacy Ad interface. All operations internally work with the new schema.
 */

/**
 * @deprecated Use ad-creatives repository directly with CreativeWithDetails type.
 *
 * Get ads by competitor ID
 * This is a facade that queries the normalized schema and transforms results to legacy format.
 */
export const getByCompetitorId = async (competitorId: string): Promise<Ad[]> => {
  try {
    logger.info(`[FACADE] Fetching ads for competitor ID: ${competitorId}`);

    // Query normalized schema
    const creatives = await adCreativesRepository.getCreativesWithDetails(competitorId);

    // Transform to legacy format
    const ads = transformCreativesToAds(creatives);

    logger.info(`[FACADE] Found ${ads.length} ads for competitor ID: ${competitorId}`);
    return ads;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`[FACADE] Failed to fetch ads for competitor ID: ${competitorId}`, { error, errorMessage });
    throw error;
  }
};

/**
 * @deprecated Use ad-creatives repository directly with CreativeWithDetails type.
 *
 * Get an ad by ID
 * This is a facade that queries the normalized schema and transforms results to legacy format.
 */
export const getById = async (id: string): Promise<Ad | undefined> => {
  try {
    logger.info(`[FACADE] Fetching ad with ID: ${id}`);

    // Query normalized schema
    const creative = await adCreativesRepository.getCreativeWithDetails(id);

    if (!creative) {
      logger.info(`[FACADE] Ad not found with ID: ${id}`);
      return undefined;
    }

    // Transform to legacy format
    const ad = transformCreativeToAd(creative);

    logger.info(`[FACADE] Found ad with ID: ${id}`);
    return ad;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`[FACADE] Failed to fetch ad with ID: ${id}`, { error, errorMessage });
    throw error;
  }
};

/**
 * @deprecated Use ad-creatives repository directly with normalized types.
 *
 * Create a new ad
 * This is a facade that transforms legacy Ad data to normalized schema and inserts it.
 */
export const create = async (data: NewAd): Promise<Ad> => {
  try {
    logger.info("[FACADE] Creating new ad", { title: data.title, competitorId: data.competitorId });

    // Transform legacy data to normalized format
    const { creative, variations, regionStats } = transformAdToCreative(data as unknown as Partial<Ad> & { id: string; competitorId: string });

    // Insert into normalized schema
    const insertedCreative = await adCreativesRepository.upsertCreative(creative);

    // Insert variations
    await adVariationsRepository.upsertBatch(insertedCreative.id, variations);

    // Insert region stats
    if (regionStats.length > 0) {
      await adRegionStatsRepository.insertBatch(regionStats);
    }

    // Fetch the complete data with details
    const creativeWithDetails = await adCreativesRepository.getCreativeWithDetails(insertedCreative.id);

    if (!creativeWithDetails) {
      throw new Error("Failed to fetch created ad");
    }

    // Transform back to legacy format
    const ad = transformCreativeToAd(creativeWithDetails);

    logger.info(`[FACADE] Ad created with ID: ${ad.id}`);
    return ad;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("[FACADE] Failed to create ad", { error, errorMessage, data });
    throw error;
  }
};

/**
 * @deprecated Use ad-creatives repository directly with normalized types.
 *
 * Create multiple ads
 * This is a facade that transforms legacy Ad data to normalized schema and inserts it.
 */
export const createMany = async (data: NewAd[]): Promise<Ad[]> => {
  try {
    logger.info(`[FACADE] Creating ${data.length} ads`);

    const createdAds: Ad[] = [];

    // Process each ad individually
    for (const adData of data) {
      const ad = await create(adData);
      createdAds.push(ad);
    }

    logger.info(`[FACADE] ${createdAds.length} ads created successfully`);
    return createdAds;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("[FACADE] Failed to create multiple ads", { error, errorMessage, count: data.length });
    throw error;
  }
};

/**
 * @deprecated Use ad-creatives repository directly with normalized types.
 *
 * Update an ad
 * This is a facade that updates the normalized schema tables.
 */
export const update = async (id: string, data: Partial<NewAd>): Promise<Ad | undefined> => {
  try {
    logger.info(`[FACADE] Updating ad with ID: ${id}`);

    // Get existing creative
    const existing = await adCreativesRepository.getByCreativeId(id);

    if (!existing) {
      logger.warn(`[FACADE] Ad not found with ID: ${id}`);
      return undefined;
    }

    // Update creative fields
    const updatedCreative = await db
      .update(adCreatives)
      .set({
        status: data.status,
        lastSeenDate: data.lastSeenDate,
        impressionsLowerBound: data.impressionsLowerBound,
        impressionsUpperBound: data.impressionsUpperBound,
        regions: data.regions || undefined,
        previewUrl: data.previewUrl || undefined,
        videoUrl: data.videoUrl || undefined,
        updatedAt: new Date(),
      })
      .where(eq(adCreatives.id, id))
      .returning();

    if (updatedCreative.length === 0) {
      logger.warn(`[FACADE] Ad not found with ID: ${id}`);
      return undefined;
    }

    // If title or description changed, update the first variation
    if (data.title || data.description) {
      const variations = await adVariationsRepository.getByCreativeId(id);
      const firstVariation = variations[0];

      if (firstVariation) {
        await db
          .update(adVariations)
          .set({
            headline: data.title || firstVariation.headline,
            description: data.description || firstVariation.description,
            updatedAt: new Date(),
          })
          .where(eq(adVariations.id, firstVariation.id));
      }
    }

    // Fetch updated creative with details
    const creativeWithDetails = await adCreativesRepository.getCreativeWithDetails(id);

    if (!creativeWithDetails) {
      return undefined;
    }

    // Transform to legacy format
    const ad = transformCreativeToAd(creativeWithDetails);

    logger.info(`[FACADE] Ad updated with ID: ${id}`);
    return ad;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`[FACADE] Failed to update ad with ID: ${id}`, { error, errorMessage });
    throw error;
  }
};

/**
 * @deprecated Use ad-creatives repository directly.
 *
 * Delete an ad
 * This is a facade that deletes from the normalized schema.
 * Cascade deletes automatically remove related variations and region stats.
 */
export const remove = async (id: string): Promise<boolean> => {
  try {
    logger.info(`[FACADE] Deleting ad with ID: ${id}`);

    // Delete from ad_creatives table (cascade deletes variations and region stats)
    const result = await db.delete(adCreatives).where(eq(adCreatives.id, id)).returning();

    if (result.length === 0) {
      logger.warn(`[FACADE] Ad not found with ID: ${id}`);
      return false;
    }

    logger.info(`[FACADE] Ad deleted with ID: ${id}`);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`[FACADE] Failed to delete ad with ID: ${id}`, { error, errorMessage });
    throw error;
  }
};

/**
 * @deprecated Use ad-creatives repository directly with normalized types.
 *
 * Upsert an ad (insert or update if exists)
 * Useful for deduplication when scraping
 * This is a facade that upserts into the normalized schema.
 */
export const upsert = async (data: NewAd): Promise<Ad> => {
  try {
    logger.info(`[FACADE] Upserting ad with ID: ${data.id}`);

    // Transform legacy data to normalized format
    const { creative, variations, regionStats } = transformAdToCreative(data as unknown as Partial<Ad> & { id: string; competitorId: string });

    // Upsert creative
    const upsertedCreative = await adCreativesRepository.upsertCreative(creative);

    // Upsert variations
    await adVariationsRepository.upsertBatch(upsertedCreative.id, variations);

    // Insert region stats (always creates new snapshots for time-series)
    if (regionStats.length > 0) {
      await adRegionStatsRepository.insertBatch(regionStats);
    }

    // Fetch complete data with details
    const creativeWithDetails = await adCreativesRepository.getCreativeWithDetails(upsertedCreative.id);

    if (!creativeWithDetails) {
      throw new Error("Failed to fetch upserted ad");
    }

    // Transform to legacy format
    const ad = transformCreativeToAd(creativeWithDetails);

    logger.info(`[FACADE] Ad upserted with ID: ${ad.id}`);
    return ad;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("[FACADE] Failed to upsert ad", { error, errorMessage, id: data.id });
    throw error;
  }
};
