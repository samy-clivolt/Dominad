/**
 * Reports API Route
 * Handles fetching and filtering reports
 */

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as reportsRepository from "@/lib/db/repositories/reports";
import { requireAuth } from "@/lib/auth/session";

/**
 * GET /api/reports
 * Fetch reports with optional filtering, pagination, and sorting (user-scoped)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);

    // Extract query parameters
    const competitorId = searchParams.get("competitorId") || undefined;
    const type = searchParams.get("type") || undefined;
    const analysisType = searchParams.get("analysisType") || undefined;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined;
    const offset = searchParams.get("offset") ? parseInt(searchParams.get("offset")!) : undefined;
    const orderBy = searchParams.get("orderBy") as 'date' | 'createdAt' | 'name' || 'date';
    const orderDirection = searchParams.get("orderDirection") as 'asc' | 'desc' || 'desc';

    logger.info("GET /api/reports - Fetching reports", {
      userId: user.id,
      competitorId,
      type,
      analysisType,
      limit,
      offset,
      orderBy,
      orderDirection,
    });

    // Fetch reports with filters (user-scoped)
    const reports = await reportsRepository.getAll(user.id, {
      competitorId,
      type,
      analysisType,
      limit,
      offset,
      orderBy,
      orderDirection,
    });

    // Get total count for pagination
    const totalCount = await reportsRepository.count(user.id, {
      competitorId,
      type,
      analysisType,
    });

    logger.info(`Fetched ${reports.length} reports (total: ${totalCount})`, { userId: user.id });

    return NextResponse.json({
      success: true,
      reports,
      totalCount,
      pagination: {
        limit: limit || reports.length,
        offset: offset || 0,
        hasMore: (offset || 0) + reports.length < totalCount,
      },
    });
  } catch (error) {
    logger.error("Error fetching reports", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}
