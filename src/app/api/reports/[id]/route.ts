/**
 * Single Report API Route
 * Handles fetching a single report by ID
 */

import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as reportsRepository from "@/lib/db/repositories/reports";
import { requireAuth } from "@/lib/auth/session";

/**
 * GET /api/reports/[id]
 * Fetch a single report by ID (user-scoped)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const user = await requireAuth();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Report ID is required" },
        { status: 400 }
      );
    }

    logger.info(`GET /api/reports/${id} - Fetching report`, { userId: user.id });

    const report = await reportsRepository.getWithAds(id, user.id);

    if (!report) {
      return NextResponse.json(
        { success: false, error: "Report not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error) {
    logger.error(`Error fetching report ${id}`, {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}

/**
 * DELETE /api/reports/[id]
 * Delete a report by ID (user-scoped)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const user = await requireAuth();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Report ID is required" },
        { status: 400 }
      );
    }

    logger.info(`DELETE /api/reports/${id} - Deleting report`, { userId: user.id });

    await reportsRepository.remove(id, user.id);

    return NextResponse.json({
      success: true,
      message: "Report deleted successfully",
    });
  } catch (error) {
    logger.error(`Error deleting report ${id}`, {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}
