/**
 * Analysis Task Status API Route
 * Returns the status and details of a specific analysis task
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as analysisTasksRepository from "@/lib/db/repositories/analysis-tasks";
import { requireAuth } from "@/lib/auth/session";

// Validation schema for task ID parameter
const taskIdSchema = z.object({
  id: z.string().min(1, "Task ID is required"),
});

/**
 * GET /api/analysis-tasks/[id]
 * Fetch task status by ID (user-scoped)
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    logger.info(`GET /api/analysis-tasks/${id} - Fetching task status`, { userId: user.id });

    // Validate task ID
    const validatedParams = taskIdSchema.parse({ id });

    // Fetch task from database (user-scoped)
    const task = await analysisTasksRepository.getById(validatedParams.id, user.id);

    if (!task) {
      logger.warn(`Task not found with ID: ${id} or unauthorized`, { userId: user.id });
      return NextResponse.json(
        {
          success: false,
          error: "Task not found",
        },
        { status: 404 }
      );
    }

    logger.info(`Task fetched successfully: ${id}`, {
      status: task.status,
      progress: task.progress,
      userId: user.id,
    });

    return NextResponse.json({
      success: true,
      task: {
        id: task.id,
        competitorId: task.competitorId,
        type: task.type,
        status: task.status,
        progress: task.progress,
        startDate: task.startDate,
        endDate: task.endDate,
        results: task.results,
        errorMessage: task.errorMessage,
        parameters: task.parameters,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error in analysis-tasks status endpoint", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error in analysis-tasks status API", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });
    return handleApiError(error, request);
  }
}
