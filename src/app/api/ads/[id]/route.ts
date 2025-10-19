import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as adsRepository from "@/lib/db/repositories/ads";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";

// Validation schema for updating an ad (all fields optional)
const updateAdSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  platform: z
    .enum(["Google Search", "Google Display", "YouTube", "Facebook", "Instagram", "LinkedIn"])
    .optional(),
  imageUrl: z.string().optional(),
  detectedDate: z.string().optional(),
  firstSeenDate: z.string().optional(),
  lastSeenDate: z.string().optional(),
  status: z.enum(["Active", "Paused", "Removed"]).optional(),
  adType: z.string().min(1).optional(),
  targetKeywords: z.array(z.string()).optional(),
  clickThroughUrl: z.string().optional(),
  previewUrl: z.string().optional(),
  impressionsLowerBound: z.number().optional(),
  impressionsUpperBound: z.number().optional(),
  regions: z.array(z.string()).optional(),
});

/**
 * GET /api/ads/[id]
 * Get a specific ad by ID
 *
 * IMPORTANT: This endpoint internally queries the normalized schema (ad_creatives, ad_variations, ad_region_stats)
 * and returns data in the legacy Ad format for backward compatibility. The returned Ad object includes
 * populated `variations` and `regionStats` arrays from the normalized schema.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info(`GET /api/ads/${id} - Fetching ad`);

    const ad = await adsRepository.getById(id);

    if (!ad) {
      logger.warn(`Ad not found with ID: ${id}`);
      return NextResponse.json({ error: "Ad not found" }, { status: 404 });
    }

    return NextResponse.json(ad);
  } catch (error) {
    return handleApiError(error, request);
  }
}

/**
 * PATCH /api/ads/[id]
 * Update a specific ad
 *
 * IMPORTANT: This endpoint internally updates data in the normalized schema (ad_creatives, ad_variations, ad_region_stats)
 * while accepting the legacy Ad format for backward compatibility. The response includes the updated Ad object
 * with populated `variations` and `regionStats` arrays.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    logger.info(`PATCH /api/ads/${id} - Updating ad`, { body });

    // Validate request body
    const validatedData = updateAdSchema.parse(body);

    const updatedAd = await adsRepository.update(id, validatedData);

    if (!updatedAd) {
      logger.warn(`Ad not found with ID: ${id}`);
      return NextResponse.json({ error: "Ad not found" }, { status: 404 });
    }

    logger.info(`Ad updated successfully with ID: ${id}`);
    return NextResponse.json(updatedAd);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map(e => e.message).join(', ');
      logger.error("Validation error updating ad", { error, errorMessage, errors: error.errors });
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return handleApiError(error, request);
  }
}

/**
 * DELETE /api/ads/[id]
 * Delete a specific ad
 *
 * IMPORTANT: This endpoint internally deletes data from the normalized schema (ad_creatives).
 * Cascade deletes automatically remove related variations and region stats.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info(`DELETE /api/ads/${id} - Deleting ad`);

    const deleted = await adsRepository.remove(id);

    if (!deleted) {
      logger.warn(`Ad not found with ID: ${id}`);
      return NextResponse.json({ error: "Ad not found" }, { status: 404 });
    }

    logger.info(`Ad deleted successfully with ID: ${id}`);
    return NextResponse.json({ success: true, message: "Ad deleted" });
  } catch (error) {
    return handleApiError(error, request);
  }
}
