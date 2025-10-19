/**
 * Google Ads Scraping API Route
 *
 * Next.js API route for scraping Google Ads data via Apify.
 * Handles authentication, actor invocation, and data transformation.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { ApifyClient } from 'apify-client';
import { z } from 'zod';

import {
  transformApifyResponseToNormalizedSchema,
  type ApifyCreative,
} from '@/lib/dashboard/apify-transformer';
import type { ScrapeGoogleAdsRequest, ScrapeGoogleAdsResponse, Ad, AdFormat } from '@/lib/dashboard/types';
import {
  DEFAULT_AD_FORMATS,
  MAX_RESULTS_LIMIT,
  DEFAULT_RESULTS_LIMIT,
  validateFormats
} from '@/lib/dashboard/ad-format-utils';
import {
  handleApiError,
  InternalServerError,
  ValidationError,
} from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import * as creativesRepository from '@/lib/db/repositories/ad-creatives';
import * as variationsRepository from '@/lib/db/repositories/ad-variations';
import * as regionStatsRepository from '@/lib/db/repositories/ad-region-stats';
import * as competitorsRepository from '@/lib/db/repositories/competitors';
import { repairUntitledVariations } from '@/lib/dashboard/youtube-metadata-repair';

/**
 * Request validation schema
 */
const requestSchema = z.object({
  competitorId: z.string().min(1, 'Competitor ID is required'),
  googleAdvertiserId: z.string().min(1, 'Google Advertiser ID is required'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  region: z.string().default('US'),
  resultsLimit: z.number().min(1).max(MAX_RESULTS_LIMIT).default(DEFAULT_RESULTS_LIMIT),
  formats: z.array(z.enum(['TEXT', 'IMAGE', 'VIDEO'])).optional().default(DEFAULT_AD_FORMATS),
}).refine(
  (data) => validateFormats(data.formats),
  { message: 'At least one ad format must be selected', path: ['formats'] }
);

/**
 * Builds the Apify actor input configuration
 *
 * Configurable to scrape different ad formats (TEXT, IMAGE, VIDEO).
 * - No format parameters = all formats
 * - Single format = specific format only
 * - Multiple formats = single request with repeated format parameters
 */
function buildApifyInput(params: ScrapeGoogleAdsRequest & { formats: AdFormat[] }) {
  const { googleAdvertiserId, startDate, endDate, region, resultsLimit, formats } = params;

  // Construct the base URL
  let url = `https://adstransparency.google.com/advertiser/${googleAdvertiserId}?authuser=0`;

  // Add format parameters if specified
  // Empty array = no format params (gets all formats)
  // Multiple formats = repeated parameters (&format=TEXT&format=IMAGE&format=VIDEO)
  if (formats && formats.length > 0) {
    formats.forEach(format => {
      url += `&format=${format}`;
    });
  }

  if (region) {
    url += `&region=${region}`;
  }

  if (startDate && endDate) {
    url += `&start-date=${startDate}&end-date=${endDate}`;
  } else if (!startDate && !endDate) {
    // Default to last 30 days if no dates specified
    url += `&preset-date=Last+30+days`;
  }

  return {
    startUrls: [{ url }],
    proxyConfiguration: {
      useApifyProxy: true,
      apifyProxyGroups: [],
    },
    shouldDownloadAssets: false, // Avoid excessive data downloads
    shouldDownloadPreviews: true, // Ensure previewUrl is populated
    ocr: false, // Disable OCR for faster scraping
    resultsLimit: resultsLimit || DEFAULT_RESULTS_LIMIT,
  };
}

/**
 * POST /api/scrape-google-ads
 *
 * Scrapes Google Ads for a given advertiser via Apify
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    // Parse and validate request body
    const body = await request.json();
    const validatedData = requestSchema.parse(body);

    // Validate that the competitor exists and user owns it
    const competitor = await competitorsRepository.getById(validatedData.competitorId, user.id);
    if (!competitor) {
      throw new ValidationError(
        `Competitor with ID "${validatedData.competitorId}" not found. Please ensure the competitor exists in the database.`,
        'COMPETITOR_NOT_FOUND'
      );
    }

    logger.info('Validated competitor', {
      competitorId: competitor.id,
      competitorName: competitor.name,
    });

    // Check for API token
    const apiToken = process.env.APIFY_API_TOKEN;
    if (!apiToken) {
      logger.error('APIFY_API_TOKEN is not configured', {
        error: new Error('Missing APIFY_API_TOKEN'),
        errorMessage: 'APIFY_API_TOKEN environment variable is not set',
        failedOperation: 'apify-initialization',
      });
      throw new InternalServerError(
        'Apify API token is not configured. Please contact support.',
        'APIFY_TOKEN_MISSING'
      );
    }

    // Initialize Apify client
    const client = new ApifyClient({
      token: apiToken,
    });

    // Build actor input
    const input = buildApifyInput(validatedData);

    logger.info('Starting Apify actor', {
      googleAdvertiserId: validatedData.googleAdvertiserId,
      region: validatedData.region,
      resultsLimit: validatedData.resultsLimit,
    });

    // Run the actor and wait for completion (5 minute timeout)
    const run = await client.actor('N8vqwV9wL9wpIsLDz').call(input, {
      timeout: 300, // 5 minutes in seconds
    });

    logger.info('Actor run completed', {
      status: run.status,
      runId: run.id,
      datasetId: run.defaultDatasetId,
    });

    // Check if run succeeded
    if (run.status !== 'SUCCEEDED') {
      throw new InternalServerError(
        `Apify actor run failed with status: ${run.status}`,
        'APIFY_RUN_FAILED'
      );
    }

    // Fetch results from dataset
    const { items } = await client.dataset(run.defaultDatasetId).listItems();

    logger.info('Retrieved items from Apify', {
      itemCount: items.length,
      datasetId: run.defaultDatasetId,
    });

    // Transform Apify data to normalized schema structure
    const transformedData = transformApifyResponseToNormalizedSchema(
      items as unknown as ApifyCreative[],
      validatedData.competitorId
    );

    logger.info('Transformed Apify data to normalized schema', {
      creativesCount: transformedData.length,
      totalVariations: transformedData.reduce((sum, t) => sum + t.variations.length, 0),
      totalRegionStats: transformedData.reduce((sum, t) => sum + t.regionStats.length, 0),
    });

    // Save to database using atomic upserts (no outer transaction needed)
    // Each repository function uses atomic INSERT...ON CONFLICT...UPDATE operations
    let savedCreativesCount = 0;
    let savedVariationsCount = 0;
    let savedRegionStatsCount = 0;
    let failedCreativesCount = 0;
    const errors: Array<{ creativeId: string; error: string }> = [];

    logger.info('Starting database operations to save creatives', {
      creativesToProcess: transformedData.length,
      competitorId: validatedData.competitorId,
    });

    // Process each creative sequentially with error handling
    for (const { creative, variations, regionStats } of transformedData) {
      try {
        // Log the creative data being inserted for debugging
        logger.info('Processing creative', {
          creativeId: creative.id,
          competitorId: creative.competitorId,
          advertiserId: creative.advertiserId,
          format: creative.format,
        });

        // 1. Upsert creative (atomic operation with ON CONFLICT)
        const savedCreative = await creativesRepository.upsertCreative(creative);
        savedCreativesCount++;

        logger.info('Upserted creative', {
          creativeId: creative.id,
          variationsCount: variations.length,
        });

        // 2. Upsert variations (atomic operations)
        const savedVariations = await variationsRepository.upsertBatch(
          savedCreative.id,
          variations
        );
        savedVariationsCount += savedVariations.length;

        logger.info('Upserted variations', {
          creativeId: savedCreative.id,
          variationsCount: savedVariations.length,
        });

        // 3. Insert region stats snapshot (always new record for time-series)
        const snapshotDate = new Date().toISOString();
        const statsWithSnapshot = regionStats.map((stat) => ({
          ...stat,
          snapshotDate,
        }));

        const savedStats = await regionStatsRepository.insertBatch(statsWithSnapshot);
        savedRegionStatsCount += savedStats.length;

        logger.info('Inserted region stats snapshot', {
          creativeId: savedCreative.id,
          regionStatsCount: savedStats.length,
          snapshotDate,
        });

        // 4. Mark old variations as removed if not present
        const activeVariationIds = savedVariations.map((v) => v.id);
        await variationsRepository.markRemovedVariations(savedCreative.id, activeVariationIds);
      } catch (creativeError) {
        failedCreativesCount++;
        const errorMsg = creativeError instanceof Error ? creativeError.message : String(creativeError);

        logger.error('Error processing creative', {
          creativeId: creative.id,
          competitorId: creative.competitorId,
          error: creativeError,
          errorMessage: errorMsg,
          stack: creativeError instanceof Error ? creativeError.stack : undefined,
        });

        errors.push({
          creativeId: creative.id,
          error: errorMsg,
        });

        // Continue processing other creatives instead of failing completely
      }
    }

    // Automatic repair for variations with "Untitled Ad"
    if (savedVariationsCount > 0) {
      logger.info('Starting automatic repair for untitled variations', {
        totalVariations: savedVariationsCount,
      });

      try {
        // Find and repair variations that were just saved with "Untitled Ad"
        const repairSummary = await repairUntitledVariations();

        logger.info('Automatic repair completed', {
          totalProcessed: repairSummary.totalProcessed,
          successful: repairSummary.successful,
          failed: repairSummary.failed,
          skipped: repairSummary.skipped,
        });
      } catch (repairError) {
        // Log but don't fail the entire scrape operation
        logger.warn('Automatic repair failed, but scrape was successful', {
          error: repairError,
          errorMessage: repairError instanceof Error ? repairError.message : 'Unknown error',
        });
      }
    }

    // Log summary of operations
    logger.info('Database operations completed', {
      successful: savedCreativesCount,
      failed: failedCreativesCount,
      totalVariations: savedVariationsCount,
      totalRegionStats: savedRegionStatsCount,
      errors: errors.length > 0 ? errors : undefined,
    });

    // If all creatives failed, throw an error
    if (failedCreativesCount === transformedData.length && transformedData.length > 0) {
      throw new InternalServerError(
        `Failed to save all ad data. Errors: ${JSON.stringify(errors)}`,
        'DATABASE_ERROR'
      );
    }

    // Return successful response with statistics
    return NextResponse.json(
      {
        success: true,
        totalCount: transformedData.length,
        stats: {
          successfulCreatives: savedCreativesCount,
          failedCreatives: failedCreativesCount,
          totalVariations: savedVariationsCount,
          totalRegionStats: savedRegionStatsCount,
          errors: errors.length > 0 ? errors : undefined,
        },
        // For backward compatibility, return a summary
        ads: transformedData.map((t) => ({
          id: t.creative.id,
          competitorId: t.creative.competitorId,
          title: t.variations[0]?.headline || 'Untitled',
          description: t.variations[0]?.description || '',
          platform: t.creative.platform as Ad['platform'],
          imageUrl: t.variations[0]?.imageUrl || undefined,
          detectedDate: t.creative.detectedDate,
          firstSeenDate: t.creative.firstSeenDate,
          lastSeenDate: t.creative.lastSeenDate,
          status: t.creative.status as Ad['status'],
          adType: t.creative.adType,
          targetKeywords: t.variations[0]?.targetKeywords || undefined,
          clickThroughUrl: t.variations[0]?.clickThroughUrl || undefined,
          previewUrl: t.creative.previewUrl,
          videoUrl: t.creative.videoUrl || undefined,
          impressionsLowerBound: t.creative.impressionsLowerBound || undefined,
          impressionsUpperBound: t.creative.impressionsUpperBound || undefined,
          regions: t.creative.regions,
        })),
      } satisfies ScrapeGoogleAdsResponse,
      { status: 200 }
    );
  } catch (error) {
    // Handle Zod validation errors specially
    if (error instanceof z.ZodError) {
      const validationError = new ValidationError(
        error.errors.map((e) => e.message).join(', '),
        'VALIDATION_ERROR'
      );
      return handleApiError(validationError, request);
    }

    // Use centralized error handler for all other errors
    return handleApiError(error, request);
  }
}
