import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";
import { textAdAnalysis } from "@/mastra/tools/text-ad-analysis";
import type { TextAdAnalysisResult } from "@/lib/dashboard/types";
import { getUserId } from "@/lib/auth/session";

// Validation schema for the request
const analyzeTextAdSchema = z.object({
  adId: z.string().min(1, "Ad ID is required"),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  variations: z.array(z.object({
    headline: z.string().optional(),
    description: z.string().optional(),
    body: z.string().optional(),
    cta: z.string().optional(),
  })).optional(),
  competitorId: z.string().min(1, "Competitor ID is required"),
  competitorName: z.string().optional(),
  landingPageUrl: z.string().transform((val) => {
    if (!val) return undefined;
    // If the URL doesn't start with http:// or https://, add https://
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
      return `https://${val}`;
    }
    return val;
  }).pipe(z.string().url()).optional(),
});

/**
 * POST /api/analyze-text-ad
 * Analyzes a text ad using the Mastra text-ad-analysis tool
 * and stores the results in the ad_insights table
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/analyze-text-ad - Starting text analysis", { body });

    // Extract userId from session
    const userId = await getUserId();
    if (!userId) {
      logger.error("POST /api/analyze-text-ad - User not authenticated");
      return NextResponse.json(
        { success: false, error: "Unauthorized - User not authenticated" },
        { status: 401 }
      );
    }

    // Validate request body
    const validatedData = analyzeTextAdSchema.parse(body);
    const { adId, title, description, variations, competitorId, competitorName, landingPageUrl } = validatedData;

    // Check if analysis already exists for this ad
    const existingAnalysis = await adInsightsRepository.getTextAnalysisByAdId(
      adId,
      competitorId
    );

    if (existingAnalysis && existingAnalysis.textAnalysis) {
      logger.info(`Text analysis already exists for ad ID: ${adId}`);
      return NextResponse.json({
        success: true,
        insight: existingAnalysis,
        cached: true,
      });
    }

    // Call the Mastra text analysis tool
    logger.info(`Calling text-ad-analysis tool for ad: ${title}`);

    // @ts-expect-error - Mastra tool execution has type issues
    const result = await textAdAnalysis.execute({
      context: {
        title,
        description,
        variations,
        competitorName,
        landingPageUrl,
      },
    });

    logger.info("Text analysis tool result:", { success: result.success });

    if (!result.success || !result.analysis) {
      const errorMessage = result.error || "Text analysis failed";
      logger.error("Text analysis failed", {
        error: result.error,
        errorMessage,
        title,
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
    const analysis = result.analysis as TextAdAnalysisResult;

    // Log key analysis metrics for debugging
    logger.info("Text ad analysis metrics:", {
      value_propositions: analysis.value_propositions?.length || 0,
      pain_points: analysis.pain_points?.length || 0,
      competitive_advantages: analysis.competitive_advantages?.length || 0,
      keywords: analysis.keywords_used?.length || 0,
      emotional_tone: analysis.emotional_tone,
      target_audience: analysis.target_audience,
    });

    const insight = await adInsightsRepository.createTextAnalysisInsight(
      adId,
      competitorId,
      analysis,
      userId
    );

    logger.info(`Text analysis completed and stored for ad ID: ${adId}`);

    return NextResponse.json({
      success: true,
      insight,
      cached: false,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error analyzing text ad", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error analyzing text ad", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}

/**
 * GET /api/analyze-text-ad
 * Get the analysis for a specific text ad
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const adId = searchParams.get("adId");
    const competitorId = searchParams.get("competitorId");

    if (!adId || !competitorId) {
      logger.warn("GET /api/analyze-text-ad - Missing required query parameters");
      return NextResponse.json(
        {
          success: false,
          error: "adId and competitorId are required query parameters",
        },
        { status: 400 }
      );
    }

    logger.info("GET /api/analyze-text-ad - Fetching text analysis", {
      adId,
      competitorId,
    });

    const analysis = await adInsightsRepository.getTextAnalysisByAdId(
      adId,
      competitorId
    );

    if (!analysis) {
      logger.info(`No text analysis found for ad ID: ${adId}`);
      return NextResponse.json(
        {
          success: false,
          error: "Text analysis not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      insight: analysis,
    });
  } catch (error) {
    logger.error("Error fetching text ad analysis", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}