import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as analysisTasksRepository from "@/lib/db/repositories/analysis-tasks";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import { nanoid } from "nanoid";
import { requireAuth } from "@/lib/auth/session";

// Validation schema for creating an analysis task
const createAnalysisTaskSchema = z.object({
  competitorId: z.string().min(1, "Competitor ID is required"),
  type: z.enum(["full-scan", "keyword-analysis", "creative-analysis", "strategy-review"]),
  status: z.enum(["pending", "running", "completed", "failed"]).default("pending"),
  parameters: z.object({
    dateRangeStart: z.string().optional(),
    dateRangeEnd: z.string().optional(),
    keywords: z.array(z.string()).optional(),
    platforms: z
      .array(
        z.enum([
          "Google Search",
          "Google Display",
          "YouTube",
          "Facebook",
          "Instagram",
          "LinkedIn",
        ])
      )
      .optional(),
    adTypes: z.array(z.string()).optional(),
  }),
  startDate: z.string(),
  endDate: z.string().optional(),
  progress: z.number().min(0).max(100).default(0),
  results: z.string().optional(),
  errorMessage: z.string().optional(),
});

/**
 * GET /api/analysis-tasks
 * Get analysis tasks filtered by competitorId (query param) (user-scoped)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const competitorId = searchParams.get("competitorId");

    if (!competitorId) {
      logger.warn("GET /api/analysis-tasks - Missing competitorId query parameter", { userId: user.id });
      return NextResponse.json(
        { error: "competitorId query parameter is required" },
        { status: 400 }
      );
    }

    logger.info(`GET /api/analysis-tasks - Fetching tasks for competitor: ${competitorId}`, { userId: user.id });
    const tasks = await analysisTasksRepository.getByCompetitorId(competitorId, user.id);
    return NextResponse.json({ tasks, total: tasks.length });
  } catch (error) {
    return handleApiError(error, request);
  }
}

/**
 * POST /api/analysis-tasks
 * Create a new analysis task (user-scoped)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    logger.info("POST /api/analysis-tasks - Creating new task", { body, userId: user.id });

    // Validate request body
    const validatedData = createAnalysisTaskSchema.parse(body);

    const newTask = await analysisTasksRepository.create({
      id: nanoid(),
      userId: user.id,
      ...validatedData,
    });

    logger.info("Analysis task created successfully", { id: newTask.id, userId: user.id });
    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map(e => e.message).join(', ');
      logger.error("Validation error creating analysis task", { error, errorMessage, errors: error.errors });
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return handleApiError(error, request);
  }
}
