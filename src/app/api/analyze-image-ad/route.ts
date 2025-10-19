import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";
import { imageAdAnalysis } from "@/mastra/tools/image-ad-analysis";
import type { ImageAdAnalysisResult } from "@/lib/dashboard/types";
import { getUserId } from "@/lib/auth/session";

// Validation schema for the request
const analyzeImageAdSchema = z.object({
  adId: z.string().min(1, "Ad ID is required"),
  imageUrl: z.string().transform((val) => {
    if (!val) return undefined;
    // If the URL doesn't start with http:// or https://, add https://
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
      return `https://${val}`;
    }
    return val;
  }).pipe(z.string().url("Valid image URL is required")),
  competitorId: z.string().min(1, "Competitor ID is required"),
  competitorName: z.string().optional(),
});

/**
 * POST /api/analyze-image-ad
 * Analyzes an image ad using the Mastra image-ad-analysis tool
 * and stores the results in the ad_insights table
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/analyze-image-ad - Starting image analysis", { body });

    // Extract userId from session
    const userId = await getUserId();
    if (!userId) {
      logger.error("POST /api/analyze-image-ad - User not authenticated");
      return NextResponse.json(
        { success: false, error: "Unauthorized - User not authenticated" },
        { status: 401 }
      );
    }

    // Validate request body
    const validatedData = analyzeImageAdSchema.parse(body);
    const { adId, imageUrl, competitorId, competitorName } = validatedData;

    // Check if analysis already exists for this ad
    const existingAnalysis = await adInsightsRepository.getImageAnalysisByAdId(
      adId,
      competitorId
    );

    if (existingAnalysis && existingAnalysis.imageAnalysis) {
      logger.info(`Image analysis already exists for ad ID: ${adId}`);
      return NextResponse.json({
        success: true,
        insight: existingAnalysis,
        cached: true,
      });
    }

    // Call the Mastra image analysis tool
    logger.info(`Calling image-ad-analysis tool for image: ${imageUrl}`);

    // @ts-expect-error - Mastra tool execution has type issues
    const result = await imageAdAnalysis.execute({
      context: {
        imageUrl,
        competitorName,
      },
    });

    logger.info("Image analysis tool result:", { success: result.success });

    if (!result.success || !result.analysis) {
      const errorMessage = result.error || "Image analysis failed";
      logger.error("Image analysis failed", {
        error: result.error,
        errorMessage,
        imageUrl,
      });

      return NextResponse.json(
        {
          success: false,
          error: errorMessage,
        },
        { status: 500 }
      );
    }

    // Store the analysis in the database
    const analysis = result.analysis as ImageAdAnalysisResult;

    // Log key analysis metrics for debugging
    logger.info("Image ad analysis metrics:", {
      text_count: analysis.text_extracted?.length || 0,
      brand_elements: analysis.brand_elements?.length || 0,
      cta: analysis.call_to_action,
      emotional_tone: analysis.emotional_tone,
      target_audience: analysis.target_audience,
    });

    const insight = await adInsightsRepository.createImageAnalysisInsight(
      adId,
      competitorId,
      analysis,
      userId
    );

    logger.info(`Image analysis completed and stored for ad ID: ${adId}`);

    return NextResponse.json({
      success: true,
      insight,
      cached: false,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error analyzing image ad", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error analyzing image ad", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}

/**
 * GET /api/analyze-image-ad
 * Get the analysis for a specific image ad
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const adId = searchParams.get("adId");
    const competitorId = searchParams.get("competitorId");

    if (!adId || !competitorId) {
      logger.warn("GET /api/analyze-image-ad - Missing required query parameters");
      return NextResponse.json(
        {
          success: false,
          error: "adId and competitorId are required query parameters",
        },
        { status: 400 }
      );
    }

    logger.info("GET /api/analyze-image-ad - Fetching image analysis", {
      adId,
      competitorId,
    });

    const analysis = await adInsightsRepository.getImageAnalysisByAdId(
      adId,
      competitorId
    );

    if (!analysis) {
      logger.info(`No image analysis found for ad ID: ${adId}`);
      return NextResponse.json(
        {
          success: false,
          error: "Image analysis not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      insight: analysis,
    });
  } catch (error) {
    logger.error("Error fetching image ad analysis", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}