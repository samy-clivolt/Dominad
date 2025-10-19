/**
 * Image & Text Batch Analysis API Route
 * Handles batch analysis requests for image and text ads only
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { nanoid } from "nanoid";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as analysisTasksRepository from "@/lib/db/repositories/analysis-tasks";
import * as adsRepository from "@/lib/db/repositories/ads";
import { startBackgroundAnalysis } from "@/lib/analysis/background-processor";
import { getUserId } from "@/lib/auth/session";

// Validation schema for image/text batch analysis request
const imageTextAnalysisRequestSchema = z.object({
  competitorId: z.string().min(1, "Competitor ID is required"),
  competitorName: z.string().min(1, "Competitor name is required"),
  adIds: z.array(z.string()).min(1, "At least one ad ID is required"),
});

/**
 * POST /api/analyze-image-text-ads
 * Triggers batch analysis for image and text ads only
 * Returns immediately with task ID - analysis runs asynchronously in the background
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/analyze-image-text-ads - Starting image/text batch analysis", { body });

    // Extract userId from session
    const userId = await getUserId();
    if (!userId) {
      logger.error("POST /api/analyze-image-text-ads - User not authenticated");
      return NextResponse.json(
        { success: false, error: "Unauthorized - User not authenticated" },
        { status: 401 }
      );
    }

    // Validate request body
    const validatedData = imageTextAnalysisRequestSchema.parse(body);
    const { competitorId, competitorName, adIds } = validatedData;

    // Fetch all ads for the competitor
    const allAds = await adsRepository.getByCompetitorId(competitorId);

    // Filter to only the requested ad IDs
    const ads = allAds.filter(ad => adIds.includes(ad.id));

    if (ads.length === 0) {
      logger.error("POST /api/analyze-image-text-ads - No ads found with provided IDs");
      return NextResponse.json(
        { success: false, error: "No ads found with the provided IDs" },
        { status: 400 }
      );
    }

    // Check for video ads
    const videoAds = ads.filter(ad => ad.adType === 'video');
    if (videoAds.length > 0) {
      logger.error("POST /api/analyze-image-text-ads - Video ads detected", {
        videoAdIds: videoAds.map(ad => ad.id),
        error: "Video ads detected",
        errorMessage: "Video ads are not supported for image/text batch analysis"
      });
      return NextResponse.json(
        {
          success: false,
          error: "Video ads are not supported for image/text batch analysis. Please select only image and text ads.",
          videoAdIds: videoAds.map(ad => ad.id),
        },
        { status: 400 }
      );
    }

    // Filter to only image and text ads
    const imageTextAds = ads.filter(ad => ad.adType === 'image' || ad.adType === 'text');

    if (imageTextAds.length === 0) {
      logger.error("POST /api/analyze-image-text-ads - No image or text ads found");
      return NextResponse.json(
        { success: false, error: "No image or text ads found in the selection" },
        { status: 400 }
      );
    }

    // Generate unique task ID
    const taskId = nanoid();

    // Create analysis task record with pending status
    const task = await analysisTasksRepository.create({
      id: taskId,
      userId,
      competitorId,
      type: "image-text-batch",
      status: "pending",
      parameters: {
        competitorName,
        analysisType: "image-text-batch",
        adIds: imageTextAds.map(ad => ad.id),
        imageAdsCount: imageTextAds.filter(ad => ad.adType === 'image').length,
        textAdsCount: imageTextAds.filter(ad => ad.adType === 'text').length,
      },
      startDate: new Date().toISOString(),
      progress: 0,
    });

    logger.info(`Image/text batch analysis task created with ID: ${taskId}`, {
      taskId,
      competitorId,
      totalAds: imageTextAds.length,
      imageAds: imageTextAds.filter(ad => ad.adType === 'image').length,
      textAds: imageTextAds.filter(ad => ad.adType === 'text').length,
    });

    // Start background processing (non-blocking)
    startBackgroundAnalysis({
      taskId,
      userId,
      competitorId,
      competitorName,
      analysisType: "image-text-batch",
      adIds: imageTextAds.map(ad => ad.id),
    });

    // Return immediately with task ID
    return NextResponse.json({
      success: true,
      taskId: task.id,
      task: {
        id: task.id,
        status: task.status,
        progress: task.progress,
        startDate: task.startDate,
        adsToAnalyze: imageTextAds.length,
      },
      message: "Image/text batch analysis started successfully. Check task status for progress.",
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error in analyze-image-text-ads", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error in analyze-image-text-ads API", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}

/**
 * GET /api/analyze-image-text-ads?competitorId={id}
 * Retrieves existing image/text batch analysis reports for a competitor
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const competitorId = searchParams.get('competitorId');

    logger.info("GET /api/analyze-image-text-ads", { competitorId });

    // Extract userId from session
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized - User not authenticated" },
        { status: 401 }
      );
    }

    if (!competitorId) {
      return NextResponse.json(
        { success: false, error: "competitorId query parameter is required" },
        { status: 400 }
      );
    }

    // Fetch image/text batch analysis tasks for this competitor
    const tasks = await analysisTasksRepository.getByCompetitorId(competitorId, userId);
    const imageTextTasks = tasks.filter(task => task.type === 'image-text-batch');

    return NextResponse.json({
      success: true,
      tasks: imageTextTasks,
      count: imageTextTasks.length,
    });

  } catch (error) {
    logger.error("Error in GET analyze-image-text-ads API", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}
