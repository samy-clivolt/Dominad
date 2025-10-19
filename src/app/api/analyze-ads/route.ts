/**
 * Analysis API Route
 * Handles ad analysis requests and report generation
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { nanoid } from "nanoid";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as analysisTasksRepository from "@/lib/db/repositories/analysis-tasks";
import { startBackgroundAnalysis } from "@/lib/analysis/background-processor";
import { getUserId } from "@/lib/auth/session";

// Validation schema for analysis request
const analysisRequestSchema = z.object({
  competitorId: z.string().min(1, "Competitor ID is required"),
  competitorName: z.string().min(1, "Competitor name is required"),
  analysisType: z.enum(['bulk-ads', 'component-specific', 'landing-page-full']),
  filters: z.object({
    regions: z.array(z.string()).optional(),
    impressionsMin: z.number().optional(),
    impressionsMax: z.number().optional(),
    dateRangeStart: z.string().optional(),
    dateRangeEnd: z.string().optional(),
    activityLengthDays: z.number().optional(),
  }).optional(),
  aspects: z.array(z.enum(['hook', 'cta', 'problem-solution', 'social-proof', 'visual-elements', 'messaging'])).optional(),
  adIds: z.array(z.string()).optional(),
  landingPageUrl: z.string().optional(),
});

/**
 * POST /api/analyze-ads
 * Triggers ad analysis and returns immediately with task ID
 * Analysis runs asynchronously in the background
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/analyze-ads - Starting async analysis", { body });

    // Extract userId from session
    const userId = await getUserId();
    if (!userId) {
      logger.error("POST /api/analyze-ads - User not authenticated");
      return NextResponse.json(
        { success: false, error: "Unauthorized - User not authenticated" },
        { status: 401 }
      );
    }

    // Validate request body
    const validatedData = analysisRequestSchema.parse(body);
    const { competitorId, competitorName, analysisType, filters, aspects, adIds, landingPageUrl } = validatedData;

    // Generate unique task ID
    const taskId = nanoid();

    // Create analysis task record with pending status
    const task = await analysisTasksRepository.create({
      id: taskId,
      userId,
      competitorId,
      type: analysisType,
      status: "pending",
      parameters: {
        competitorName,
        analysisType,
        filters: filters || null,
        aspects: aspects || null,
        adIds: adIds || null,
        landingPageUrl: landingPageUrl || null,
      },
      startDate: new Date().toISOString(),
      progress: 0,
    });

    logger.info(`Analysis task created with ID: ${taskId}`, {
      taskId,
      competitorId,
      analysisType,
    });

    // Start background processing (non-blocking)
    startBackgroundAnalysis({
      taskId,
      userId,
      competitorId,
      competitorName,
      analysisType,
      filters,
      aspects,
      adIds,
      landingPageUrl,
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
      },
      message: "Analysis started successfully. Check task status for progress.",
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error in analyze-ads", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error in analyze-ads API", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}

