import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as competitorsRepository from "@/lib/db/repositories/competitors";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import { requireAuth } from "@/lib/auth/session";

// Validation schema for updating a competitor (all fields optional)
const updateCompetitorSchema = z.object({
  name: z.string().min(1).optional(),
  website: z.string().transform((val) => {
    if (!val) return undefined;
    // If the URL doesn't start with http:// or https://, add https://
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
      return `https://${val}`;
    }
    return val;
  }).pipe(z.string().url()).optional(),
  domain: z.string().min(1).optional(),
  status: z.enum(["Active", "Inactive", "Monitoring"]).optional(),
  googleAdvertiserId: z.string().min(1).optional(),
  targetCountries: z.array(z.string()).optional(),
  targetLanguages: z.array(z.string()).optional(),
  niche: z.string().optional(),
  industry: z.string().optional(),
  lastAnalysisDate: z.string().optional(),
  isMonitoring: z.boolean().optional(),
});

/**
 * GET /api/competitors/[id]
 * Get a specific competitor by ID (user-scoped)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    logger.info(`GET /api/competitors/${id} - Fetching competitor`, { userId: user.id });

    const competitor = await competitorsRepository.getById(id, user.id);

    if (!competitor) {
      logger.warn(`Competitor not found with ID: ${id} or unauthorized`, { userId: user.id });
      return NextResponse.json({ error: "Competitor not found" }, { status: 404 });
    }

    return NextResponse.json(competitor);
  } catch (error) {
    return handleApiError(error, request);
  }
}

/**
 * PATCH /api/competitors/[id]
 * Update a specific competitor (user-scoped)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json();
    logger.info(`PATCH /api/competitors/${id} - Updating competitor`, { body, userId: user.id });

    // Validate request body
    const validatedData = updateCompetitorSchema.parse(body);

    const updatedCompetitor = await competitorsRepository.update(id, user.id, validatedData);

    if (!updatedCompetitor) {
      logger.warn(`Competitor not found with ID: ${id} or unauthorized`, { userId: user.id });
      return NextResponse.json({ error: "Competitor not found" }, { status: 404 });
    }

    logger.info(`Competitor updated successfully with ID: ${id}`, { userId: user.id });
    return NextResponse.json(updatedCompetitor);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map(e => e.message).join(', ');
      logger.error("Validation error updating competitor", { error, errorMessage, errors: error.errors });
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return handleApiError(error, request);
  }
}

/**
 * DELETE /api/competitors/[id]
 * Delete a specific competitor (user-scoped)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    logger.info(`DELETE /api/competitors/${id} - Deleting competitor`, { userId: user.id });

    const deleted = await competitorsRepository.remove(id, user.id);

    if (!deleted) {
      logger.warn(`Competitor not found with ID: ${id} or unauthorized`, { userId: user.id });
      return NextResponse.json({ error: "Competitor not found" }, { status: 404 });
    }

    logger.info(`Competitor deleted successfully with ID: ${id}`, { userId: user.id });
    return NextResponse.json({ success: true, message: "Competitor deleted" });
  } catch (error) {
    return handleApiError(error, request);
  }
}
