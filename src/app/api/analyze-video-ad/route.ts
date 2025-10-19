import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";
import { videoAnalysisAdvanced } from "@/mastra/tools/video-analysis-advanced";
import type { VideoAnalysisResult } from "@/lib/dashboard/types";

// Validation schema for the request
const analyzeVideoAdSchema = z.object({
  adId: z.string().min(1, "Ad ID is required"),
  videoUrl: z.string().url("Valid video URL is required"),
  competitorId: z.string().min(1, "Competitor ID is required"),
});

/**
 * POST /api/analyze-video-ad
 * Analyzes a video ad using the Mastra video-analysis-advanced tool
 * and stores the results in the ad_insights table
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/analyze-video-ad - Starting video analysis", { body });

    // Validate request body
    const validatedData = analyzeVideoAdSchema.parse(body);
    const { adId, videoUrl, competitorId } = validatedData;

    // Check if analysis already exists for this ad
    const existingAnalysis = await adInsightsRepository.getVideoAnalysisByAdId(
      adId,
      competitorId
    );

    if (existingAnalysis && existingAnalysis.aiAnalysis) {
      logger.info(`Video analysis already exists for ad ID: ${adId}`);
      return NextResponse.json({
        success: true,
        insight: existingAnalysis,
        cached: true,
      });
    }

    // Call the Mastra video analysis tool
    logger.info(`Calling video-analysis-advanced tool for video: ${videoUrl}`);

    // @ts-expect-error - Mastra tool execution has type issues
    const result = await videoAnalysisAdvanced.execute({
      context: {
        videoSource: videoUrl,
      },
    });

    logger.info("Video analysis tool result:", { success: result.success });

    if (!result.success || !result.analysis) {
      const errorMessage = result.error || "Video analysis failed";
      const isServerless = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';

      logger.error("Video analysis failed", {
        error: result.error,
        errorMessage,
        videoUrl,
        isServerless,
        platform: isServerless ? 'vercel' : 'local',
        env: {
          VERCEL: process.env.VERCEL,
          VERCEL_REGION: process.env.VERCEL_REGION,
          NODE_ENV: process.env.NODE_ENV,
        }
      });

      // Determine appropriate HTTP status code based on error type
      const isTemporaryError = errorMessage.includes('ENOSPC') || errorMessage.includes('no space');
      const statusCode = isTemporaryError ? 503 : 500;

      return NextResponse.json(
        {
          success: false,
          error: errorMessage,
          platform: isServerless ? 'vercel' : 'local',
          storageBackend: isServerless ? 'tmp' : 'public',
        },
        { status: statusCode }
      );
    }

    // Store the analysis in the database
    const analysis = result.analysis as VideoAnalysisResult;

    // Log key structural analysis metrics for debugging
    logger.info("Enhanced video analysis metrics:", {
      hook_type: analysis.hook_type,
      hook_score: analysis.hook_score,
      video_type: analysis.video_type,
      pacing: analysis.pacing,
      cta_urgency: analysis.cta_urgency,
      sentiment_analysis: analysis.sentiment_analysis,
      problem_presented: analysis.problem_presented,
      has_demonstration: analysis.has_demonstration,
      has_testimonials: analysis.has_testimonials,
      scene_changes: analysis.scene_changes,
    });

    const insight = await adInsightsRepository.createVideoAnalysisInsight(
      adId,
      competitorId,
      analysis
    );

    logger.info(`Video analysis completed and stored for ad ID: ${adId}`);

    return NextResponse.json({
      success: true,
      insight,
      cached: false,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error analyzing video ad", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error analyzing video ad", { error, errorMessage: error instanceof Error ? error.message : "Unknown error" });
    return handleApiError(error, request);
  }
}

/**
 * GET /api/analyze-video-ad
 * Get the analysis for a specific video ad
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const adId = searchParams.get("adId");
    const competitorId = searchParams.get("competitorId");

    if (!adId || !competitorId) {
      logger.warn("GET /api/analyze-video-ad - Missing required query parameters");
      return NextResponse.json(
        { error: "adId and competitorId query parameters are required" },
        { status: 400 }
      );
    }

    logger.info(`GET /api/analyze-video-ad - Fetching analysis for ad ID: ${adId}`);

    const insight = await adInsightsRepository.getVideoAnalysisByAdId(
      adId,
      competitorId
    );

    if (!insight) {
      return NextResponse.json(
        { error: "Video analysis not found for this ad" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      insight,
    });
  } catch (error) {
    return handleApiError(error, request);
  }
}
