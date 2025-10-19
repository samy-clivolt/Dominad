import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getImageAnalysisByAdId,
  getTextAnalysisByAdId,
  getLandingPageAnalysisByAdId,
} from "@/lib/db/repositories/ad-insights";
import { logger } from "@/lib/logger";

const querySchema = z.object({
  competitorId: z.string().min(1, "Competitor ID is required"),
});

/**
 * GET /api/ads/[id]/analysis?competitorId=xxx
 * Fetches all existing analyses (image, text, landing page) for a specific ad
 * Returns null for analyses that don't exist
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: adId } = await params;
    const { searchParams } = new URL(request.url);
    const competitorId = searchParams.get("competitorId");

    logger.info(`Fetching analyses for ad: ${adId}`, { adId, competitorId });

    // Validate query parameters
    const validation = querySchema.safeParse({ competitorId });
    if (!validation.success) {
      logger.warn("Invalid query parameters for analysis fetch", {
        adId,
        errors: validation.error.errors,
      });
      return NextResponse.json(
        {
          success: false,
          error: "Competitor ID is required",
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const validatedCompetitorId = validation.data.competitorId;

    // Fetch all three analysis types in parallel for optimal performance
    const [imageInsight, textInsight, landingPageInsight] = await Promise.all([
      getImageAnalysisByAdId(adId, validatedCompetitorId),
      getTextAnalysisByAdId(adId, validatedCompetitorId),
      getLandingPageAnalysisByAdId(adId, validatedCompetitorId),
    ]);

    logger.info("Analysis fetch complete", {
      adId,
      hasImage: !!imageInsight,
      hasText: !!textInsight,
      hasLandingPage: !!landingPageInsight,
    });

    return NextResponse.json({
      success: true,
      analyses: {
        image: imageInsight?.imageAnalysis || null,
        text: textInsight?.textAnalysis || null,
        landingPage: landingPageInsight?.landingPageAnalysis || null,
      },
      cached: true, // Indicates data came from database
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to fetch ad analyses", {
      error,
      errorMessage,
      adId: (await params).id,
    });

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch analyses",
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}
