import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-error-handler";
import { logger } from "@/lib/logger";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";
import { firecrawlScrapeWithSchema } from "@/mastra/tools/firecrawl-scrape-with-schema";
import type { LandingPageAnalysisResult } from "@/lib/dashboard/types";

// Validation schema for the request
const analyzeLandingPageSchema = z.object({
  adId: z.string().min(1, "Ad ID is required"),
  landingPageUrl: z.string().transform((val) => {
    if (!val) return undefined;
    // If the URL doesn't start with http:// or https://, add https://
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
      return `https://${val}`;
    }
    return val;
  }).pipe(z.string().url("Valid landing page URL is required")),
  competitorId: z.string().min(1, "Competitor ID is required"),
});

/**
 * POST /api/analyze-landing-page
 * Analyzes a landing page using the Mastra firecrawl-scrape-with-schema tool
 * and stores the results in the ad_insights table
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("POST /api/analyze-landing-page - Starting landing page analysis", { body });

    // Validate request body
    const validatedData = analyzeLandingPageSchema.parse(body);
    const { adId, landingPageUrl, competitorId } = validatedData;

    // Check if analysis already exists for this ad
    const existingAnalysis = await adInsightsRepository.getLandingPageAnalysisByAdId(
      adId,
      competitorId
    );

    if (existingAnalysis && existingAnalysis.landingPageAnalysis) {
      logger.info(`Landing page analysis already exists for ad ID: ${adId}`);
      return NextResponse.json({
        success: true,
        insight: existingAnalysis,
        cached: true,
      });
    }

    // Check if Firecrawl API key is configured
    if (!process.env.FIRECRAWL_API_KEY) {
      logger.error("FIRECRAWL_API_KEY not configured");
      return NextResponse.json(
        {
          success: false,
          error: "Landing page analysis is not configured. Please set FIRECRAWL_API_KEY in environment variables.",
        },
        { status: 503 }
      );
    }

    // Call the Mastra firecrawl tool
    logger.info(`Calling firecrawl-scrape-with-schema tool for URL: ${landingPageUrl}`);

    const systemPrompt = `You are analyzing an advertising landing page for competitive intelligence.
    Extract all relevant marketing information including:
    - Current promotions and special offers (discounts, codes, expiration dates)
    - Main value proposition, headline, and unique selling points
    - Product/service offerings with pricing when available
    - Social proof elements (testimonials with author names, customer counts, trust badges, certifications)
    - Call-to-action buttons (identify primary vs secondary CTAs, trial offers, demo requests)
    - Contact information and support availability

    Focus on information that would be useful for understanding the competitor's marketing strategy and conversion tactics.
    Be thorough and extract as much detail as possible.`;

    // @ts-expect-error - Mastra tool execution has type issues
    const result = await firecrawlScrapeWithSchema.execute({
      context: {
        url: landingPageUrl,
        systemPrompt,
      },
    });

    logger.info("Landing page analysis tool result:", { success: result.success });

    if (!result.success || !result.data?.json) {
      logger.error("Landing page analysis failed", {
        error: result.error,
        errorMessage: result.error || "Landing page analysis failed"
      });
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Landing page analysis failed",
        },
        { status: 500 }
      );
    }

    // Store the analysis in the database
    const analysis = result.data.json as LandingPageAnalysisResult;

    // Log key analysis metrics for debugging
    logger.info("Landing page analysis metrics:", {
      hasPromotions: !!analysis.promotions && analysis.promotions.length > 0,
      promotionsCount: analysis.promotions?.length || 0,
      valuePropositionHeadline: analysis.valueProposition?.headline,
      uspCount: analysis.valueProposition?.uniqueSellingPoints?.length || 0,
      productsCount: analysis.products?.length || 0,
      hasTestimonials: !!analysis.socialProof?.testimonials && analysis.socialProof.testimonials.length > 0,
      ctaCount: analysis.callsToAction?.length || 0,
      hasContactInfo: !!analysis.contactInfo,
    });

    const insight = await adInsightsRepository.createLandingPageAnalysisInsight(
      adId,
      competitorId,
      analysis
    );

    logger.info(`Landing page analysis completed and stored for ad ID: ${adId}`);

    return NextResponse.json({
      success: true,
      insight,
      cached: false,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors.map((e) => e.message).join(", ");
      logger.error("Validation error analyzing landing page", {
        error,
        errorMessage,
        errors: error.errors,
      });
      return NextResponse.json(
        { success: false, error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    logger.error("Error analyzing landing page", {
      error,
      errorMessage: error instanceof Error ? error.message : "Unknown error"
    });
    return handleApiError(error, request);
  }
}

/**
 * GET /api/analyze-landing-page
 * Get the analysis for a specific landing page
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const adId = searchParams.get("adId");
    const competitorId = searchParams.get("competitorId");

    if (!adId || !competitorId) {
      logger.warn("GET /api/analyze-landing-page - Missing required query parameters");
      return NextResponse.json(
        { error: "adId and competitorId query parameters are required" },
        { status: 400 }
      );
    }

    logger.info(`GET /api/analyze-landing-page - Fetching analysis for ad ID: ${adId}`);

    const insight = await adInsightsRepository.getLandingPageAnalysisByAdId(
      adId,
      competitorId
    );

    if (!insight) {
      return NextResponse.json(
        { error: "Landing page analysis not found for this ad" },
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
