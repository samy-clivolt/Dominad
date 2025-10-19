import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as adsRepository from "@/lib/db/repositories/ads";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import { nanoid } from "nanoid";
import {
  getAdsWithFullAnalysis,
  getAdsWithVideoAnalysis,
} from "@/lib/analysis/ad-analysis-status";
import { requireAuth } from "@/lib/auth/session";
import * as competitorsRepository from "@/lib/db/repositories/competitors";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";

// Validation schema for creating an ad
const createAdSchema = z.object({
  competitorId: z.string().min(1, "Competitor ID is required"),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  platform: z.enum([
    "Google Search",
    "Google Display",
    "YouTube",
    "Facebook",
    "Instagram",
    "LinkedIn",
  ]),
  imageUrl: z.string().optional(),
  detectedDate: z.string(),
  firstSeenDate: z.string(),
  lastSeenDate: z.string(),
  status: z.enum(["Active", "Paused", "Removed"]).default("Active"),
  adType: z.string().min(1, "Ad type is required"),
  targetKeywords: z.array(z.string()).optional(),
  clickThroughUrl: z.string().optional(),
  previewUrl: z.string().optional(),
  impressionsLowerBound: z.number().optional(),
  impressionsUpperBound: z.number().optional(),
  regions: z.array(z.string()).optional(),
});

/**
 * GET /api/ads
 * Get ads filtered by competitorId (query param)
 *
 * Query parameters:
 * - competitorId (required): Filter ads by competitor
 * - hasFullAnalysis (optional): Filter ads with both video and landing page analysis
 * - hasVideoAnalysis (optional): Filter ads with video analysis only
 * - withAnalysisOnly (optional): Filter ads with image or text analysis stored in database
 *
 * IMPORTANT: This endpoint internally queries the normalized schema (ad_creatives, ad_variations, ad_region_stats)
 * and returns data in the legacy Ad format for backward compatibility. The returned Ad objects include
 * populated `variations` and `regionStats` arrays from the normalized schema.
 *
 * Response format:
 * {
 *   ads: Ad[] - Array of ads with populated variations and regionStats
 *   total: number - Total count of ads
 * }
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const competitorId = searchParams.get("competitorId");
    const hasFullAnalysis = searchParams.get("hasFullAnalysis") === "true";
    const hasVideoAnalysis = searchParams.get("hasVideoAnalysis") === "true";
    const withAnalysisOnly = searchParams.get("withAnalysisOnly") === "true";

    if (!competitorId) {
      logger.warn("GET /api/ads - Missing competitorId query parameter", { userId: user.id });
      return NextResponse.json(
        { error: "competitorId query parameter is required" },
        { status: 400 }
      );
    }

    // Verify user owns the competitor
    const competitor = await competitorsRepository.getById(competitorId, user.id);
    if (!competitor) {
      logger.warn(`Competitor not found or unauthorized: ${competitorId}`, { userId: user.id });
      return NextResponse.json(
        { error: "Competitor not found" },
        { status: 403 }
      );
    }

    logger.info(`GET /api/ads - Fetching ads for competitor: ${competitorId}`, {
      hasFullAnalysis,
      hasVideoAnalysis,
      withAnalysisOnly,
      userId: user.id,
    });

    let ads;

    // Apply analysis filters if requested
    if (hasFullAnalysis) {
      ads = await getAdsWithFullAnalysis(competitorId);
    } else if (hasVideoAnalysis) {
      ads = await getAdsWithVideoAnalysis(competitorId);
    } else {
      ads = await adsRepository.getByCompetitorId(competitorId);
    }

    // Filter to only ads with existing analysis if requested
    if (withAnalysisOnly) {
      const adIdsWithAnalysis = await adInsightsRepository.getAdIdsWithAnalysis(competitorId);
      ads = ads.filter((ad) => adIdsWithAnalysis.has(ad.id));
      logger.info(`Filtered to ${ads.length} ads with existing analysis`, { userId: user.id });
    }

    return NextResponse.json({ ads, total: ads.length });
  } catch (error) {
    return handleApiError(error, request);
  }
}

/**
 * POST /api/ads
 * Create one or multiple ads
 *
 * IMPORTANT: This endpoint internally stores data in the normalized schema (ad_creatives, ad_variations, ad_region_stats)
 * while accepting the legacy Ad format for backward compatibility. The response includes the created Ad objects
 * with populated `variations` and `regionStats` arrays.
 *
 * Accepts either a single Ad object or an array of Ad objects.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    logger.info("POST /api/ads - Creating new ad(s)", { body, userId: user.id });

    // Check if body is an array (bulk create) or single object
    if (Array.isArray(body)) {
      // Validate all ads
      const validatedAds = body.map((ad) => createAdSchema.parse(ad));

      // Verify user owns all competitors
      const competitorIds = [...new Set(validatedAds.map(ad => ad.competitorId))];
      for (const competitorId of competitorIds) {
        const competitor = await competitorsRepository.getById(competitorId, user.id);
        if (!competitor) {
          return NextResponse.json(
            { error: `Competitor not found: ${competitorId}` },
            { status: 403 }
          );
        }
      }

      // Add IDs to all ads
      const adsWithIds = validatedAds.map((ad) => ({
        id: nanoid(),
        ...ad,
      }));

      const createdAds = await adsRepository.createMany(adsWithIds);
      logger.info(`${createdAds.length} ads created successfully`, { userId: user.id });
      return NextResponse.json({ ads: createdAds, total: createdAds.length }, { status: 201 });
    } else {
      // Single ad creation
      const validatedData = createAdSchema.parse(body);

      // Verify user owns the competitor
      const competitor = await competitorsRepository.getById(validatedData.competitorId, user.id);
      if (!competitor) {
        return NextResponse.json(
          { error: "Competitor not found" },
          { status: 403 }
        );
      }

      const newAd = await adsRepository.create({
        id: nanoid(),
        ...validatedData,
      });

      logger.info("Ad created successfully", { id: newAd.id, userId: user.id });
      return NextResponse.json(newAd, { status: 201 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map(e => e.message).join(', ');
      logger.error("Validation error creating ad(s)", { error, errorMessage, errors: error.errors });
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return handleApiError(error, request);
  }
}
