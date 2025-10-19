import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as competitorsRepository from "@/lib/db/repositories/competitors";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import { nanoid } from "nanoid";
import { requireAuth } from "@/lib/auth/session";

// Validation schema for creating a competitor
const createCompetitorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  website: z.string().url("Invalid website URL"),
  domain: z.string().min(1, "Domain is required"),
  status: z.enum(["Active", "Inactive", "Monitoring"]).default("Active"),
  googleAdvertiserId: z.string().min(1, "Google Advertiser ID is required"),
  targetCountries: z.array(z.string()).default([]),
  targetLanguages: z.array(z.string()).default([]),
  niche: z.string().default(""),
  industry: z.string().default(""),
  isMonitoring: z.boolean().default(false),
});

/**
 * GET /api/competitors
 * Get all competitors for the authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    logger.info("GET /api/competitors - Fetching all competitors", { userId: user.id });
    const competitors = await competitorsRepository.getAll(user.id);
    return NextResponse.json({ competitors, total: competitors.length });
  } catch (error) {
    return handleApiError(error, request);
  }
}

/**
 * POST /api/competitors
 * Create a new competitor for the authenticated user
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    logger.info("POST /api/competitors - Creating new competitor", { body, userId: user.id });

    // Validate request body
    const validatedData = createCompetitorSchema.parse(body);

    // Create competitor with generated ID and user association
    const newCompetitor = await competitorsRepository.create({
      id: nanoid(),
      userId: user.id,
      ...validatedData,
    });

    logger.info("Competitor created successfully", { id: newCompetitor.id, userId: user.id });
    return NextResponse.json(newCompetitor, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map(e => e.message).join(', ');
      logger.error("Validation error creating competitor", { error, errorMessage, errors: error.errors });
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return handleApiError(error, request);
  }
}
