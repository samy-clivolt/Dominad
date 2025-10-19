import { db } from "@/lib/db/client";
import { adVariations, type AdVariation, type NewAdVariation } from "@/lib/db/schema";
import { eq, and, notInArray, desc } from "drizzle-orm";

/**
 * Upsert a variation by composite ID (creative_id + variation_hash)
 * Updates if exists, creates if new
 * Uses atomic INSERT ... ON CONFLICT ... DO UPDATE to prevent race conditions
 */
export const upsertVariation = async (data: NewAdVariation): Promise<AdVariation> => {
  const result = await db
    .insert(adVariations)
    .values(data)
    .onConflictDoUpdate({
      target: adVariations.id,
      set: {
        ...data,
        updatedAt: new Date(),
      },
    })
    .returning();

  return result[0];
};

/**
 * Get all variations for a creative
 */
export const getByCreativeId = async (creativeId: string): Promise<AdVariation[]> => {
  return db
    .select()
    .from(adVariations)
    .where(eq(adVariations.creativeId, creativeId))
    .orderBy(desc(adVariations.firstSeenDate));
};

/**
 * Batch upsert variations for a creative
 * Uses atomic INSERT ... ON CONFLICT ... DO UPDATE for each variation
 * Note: Assumes it's called within a transaction context from the caller
 */
export const upsertBatch = async (
  creativeId: string,
  variations: NewAdVariation[]
): Promise<AdVariation[]> => {
  if (variations.length === 0) {
    return [];
  }

  const results: AdVariation[] = [];

  // Process each variation with atomic upsert
  // No nested transaction - caller should provide transaction context
  for (const variation of variations) {
    const result = await db
      .insert(adVariations)
      .values(variation)
      .onConflictDoUpdate({
        target: adVariations.id,
        set: {
          ...variation,
          updatedAt: new Date(),
        },
      })
      .returning();

    results.push(result[0]);
  }

  return results;
};

/**
 * Mark variations as removed if not present in latest scrape
 * Soft delete - keeps historical data
 */
export const markRemovedVariations = async (
  creativeId: string,
  activeVariationIds: string[]
): Promise<void> => {
  if (activeVariationIds.length === 0) {
    // If no active variations, mark all as removed
    await db
      .update(adVariations)
      .set({
        status: "Removed",
        updatedAt: new Date(),
      })
      .where(eq(adVariations.creativeId, creativeId));
  } else {
    // Mark variations not in active list as removed
    await db
      .update(adVariations)
      .set({
        status: "Removed",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(adVariations.creativeId, creativeId),
          notInArray(adVariations.id, activeVariationIds)
        )
      );
  }
};

/**
 * Get a single variation by ID
 */
export const getById = async (variationId: string): Promise<AdVariation | undefined> => {
  const results = await db
    .select()
    .from(adVariations)
    .where(eq(adVariations.id, variationId))
    .limit(1);

  return results[0];
};

/**
 * Update variation status
 */
export const updateStatus = async (
  variationId: string,
  status: string
): Promise<AdVariation | undefined> => {
  const updated = await db
    .update(adVariations)
    .set({
      status,
      updatedAt: new Date(),
    })
    .where(eq(adVariations.id, variationId))
    .returning();

  return updated[0];
};
