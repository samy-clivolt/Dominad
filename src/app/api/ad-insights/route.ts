import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import { nanoid } from "nanoid";

// Validation schema for creating an ad insight
const createAdInsightSchema = z.object({
  competitorId: z.string().min(1, "Competitor ID is required"),
  metricName: z.string().min(1, "Metric name is required"),
  value: z.number(),
  previousValue: z.number(),
  trend: z.enum(["up", "down", "stable"]),
  period: z.string().min(1, "Period is required"),
  category: z.string().min(1, "Category is required"),
  aiAnalysis: z.record(z.any()).optional(), // Optional JSONB field for AI analysis
});

/**
 * GET /api/ad-insights
 * Get ad insights filtered by competitorId and optionally by category or adId
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const competitorId = searchParams.get("competitorId");
    const category = searchParams.get("category");
    const adId = searchParams.get("adId");

    if (!competitorId) {
      logger.warn("GET /api/ad-insights - Missing competitorId query parameter");
      return NextResponse.json(
        { error: "competitorId query parameter is required" },
        { status: 400 }
      );
    }

    logger.info(`GET /api/ad-insights - Fetching insights for competitor: ${competitorId}`);

    let insights;

    // Check if requesting video analysis for a specific ad
    if (adId) {
      const insight = await adInsightsRepository.getVideoAnalysisByAdId(adId, competitorId);
      return NextResponse.json({ insights: insight ? [insight] : [], total: insight ? 1 : 0 });
    } else if (category) {
      insights = await adInsightsRepository.getByCategory(competitorId, category);
    } else {
      insights = await adInsightsRepository.getByCompetitorId(competitorId);
    }

    return NextResponse.json({ insights, total: insights.length });
  } catch (error) {
    return handleApiError(error, request);
  }
}

/**
 * POST /api/ad-insights
 * Create one or multiple ad insights
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/ad-insights - Creating new insight(s)", { body });

    // Check if body is an array (bulk create) or single object
    if (Array.isArray(body)) {
      // Validate all insights
      const validatedInsights = body.map((insight) => createAdInsightSchema.parse(insight));

      // Add IDs to all insights
      const insightsWithIds = validatedInsights.map((insight) => ({
        id: nanoid(),
        ...insight,
      }));

      const createdInsights = await adInsightsRepository.createMany(insightsWithIds);
      logger.info(`${createdInsights.length} ad insights created successfully`);
      return NextResponse.json(
        { insights: createdInsights, total: createdInsights.length },
        { status: 201 }
      );
    } else {
      // Single insight creation
      const validatedData = createAdInsightSchema.parse(body);
      const newInsight = await adInsightsRepository.create({
        id: nanoid(),
        ...validatedData,
      });

      logger.info("Ad insight created successfully", { id: newInsight.id });
      return NextResponse.json(newInsight, { status: 201 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map(e => e.message).join(', ');
      logger.error("Validation error creating ad insight(s)", { error, errorMessage, errors: error.errors });
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return handleApiError(error, request);
  }
}
