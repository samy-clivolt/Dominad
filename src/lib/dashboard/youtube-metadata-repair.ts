/**
 * YouTube Metadata Repair Utility
 *
 * Provides functions for automatically repairing ad variations that have
 * "Untitled Ad" as their headline by fetching actual metadata from YouTube API.
 */

import { db } from '@/lib/db/client';
import { adVariations, adCreatives } from '@/lib/db/schema';
import { eq, and, isNotNull } from 'drizzle-orm';
import { extractYouTubeVideoId, fetchYouTubeMetadataFromAPI } from './youtube-utils';
import { logger } from '@/lib/logger';

/**
 * Result of a single variation repair operation
 */
export interface RepairResult {
  variationId: string;
  status: 'success' | 'failed' | 'skipped';
  reason?: string;
  newTitle?: string;
}

/**
 * Summary of the entire repair operation
 */
export interface RepairSummary {
  totalProcessed: number;
  successful: number;
  failed: number;
  skipped: number;
  results: RepairResult[];
}

/**
 * Delay utility for rate limiting
 */
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Repairs a single ad variation by fetching YouTube metadata
 * @param variationId - The variation ID to repair
 * @param creativeId - The creative ID associated with the variation
 * @returns RepairResult indicating success, failure, or skipped
 */
export async function repairSingleVariation(
  variationId: string,
  creativeId: string
): Promise<RepairResult> {
  try {
    // Fetch the creative to get the video URL
    const creative = await db.query.adCreatives.findFirst({
      where: eq(adCreatives.id, creativeId),
    });

    if (!creative) {
      logger.warn('Creative not found for variation', {
        variationId,
        creativeId,
      });
      return {
        variationId,
        status: 'skipped',
        reason: 'Creative not found',
      };
    }

    // Extract video ID from video URL
    if (!creative.videoUrl) {
      return {
        variationId,
        status: 'skipped',
        reason: 'No video URL',
      };
    }

    const videoId = extractYouTubeVideoId(creative.videoUrl);
    if (!videoId) {
      logger.warn('Failed to extract video ID from URL', {
        variationId,
        creativeId,
        videoUrl: creative.videoUrl,
      });
      return {
        variationId,
        status: 'skipped',
        reason: 'No valid video ID',
      };
    }

    // Fetch YouTube metadata
    const metadata = await fetchYouTubeMetadataFromAPI(videoId);

    if (!metadata.success) {
      logger.warn('Failed to fetch YouTube metadata', {
        variationId,
        creativeId,
        videoId,
        error: metadata.error,
      });
      return {
        variationId,
        status: 'failed',
        reason: metadata.error,
      };
    }

    // Update the variation with the fetched metadata
    await db
      .update(adVariations)
      .set({
        headline: metadata.title || 'Untitled Ad',
        description: metadata.description || '',
        updatedAt: new Date(),
      })
      .where(eq(adVariations.id, variationId));

    logger.debug('Successfully repaired variation', {
      variationId,
      creativeId,
      videoId,
      newTitle: metadata.title,
    });

    return {
      variationId,
      status: 'success',
      newTitle: metadata.title,
    };
  } catch (error) {
    logger.error('Failed to repair variation', {
      variationId,
      creativeId,
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });

    return {
      variationId,
      status: 'failed',
      reason: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Finds all ad variations with "Untitled Ad" headline that have associated video URLs
 * @returns Array of variation and creative ID pairs
 */
export async function findUntitledVariations(): Promise<
  Array<{ variationId: string; creativeId: string }>
> {
  try {
    const results = await db
      .select({
        variationId: adVariations.id,
        creativeId: adCreatives.id,
        headline: adVariations.headline,
        videoUrl: adCreatives.videoUrl,
      })
      .from(adVariations)
      .leftJoin(adCreatives, eq(adVariations.creativeId, adCreatives.id))
      .where(
        and(
          eq(adVariations.headline, 'Untitled Ad'),
          isNotNull(adCreatives.videoUrl)
        )
      );

    logger.info('Found untitled variations', {
      count: results.length,
    });

    // Filter out any results where creativeId is null (shouldn't happen due to foreign key constraint)
    return results
      .filter((r) => r.creativeId !== null)
      .map((r) => ({
        variationId: r.variationId,
        creativeId: r.creativeId as string,
      }));
  } catch (error) {
    logger.error('Failed to find untitled variations', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Repairs all untitled variations or a specific list of variation IDs
 * @param variationIds - Optional array of specific variation IDs to repair
 * @returns RepairSummary with statistics and detailed results
 */
export async function repairUntitledVariations(
  variationIds?: string[]
): Promise<RepairSummary> {
  let variations: Array<{ variationId: string; creativeId: string }> = [];

  if (variationIds && variationIds.length > 0) {
    // Repair specific variations
    logger.info('Repairing specific variations', {
      count: variationIds.length,
      variationIds,
    });

    // Fetch creativeIds for the specified variations
    for (const variationId of variationIds) {
      const variation = await db.query.adVariations.findFirst({
        where: eq(adVariations.id, variationId),
      });

      if (variation && variation.creativeId) {
        variations.push({
          variationId: variation.id,
          creativeId: variation.creativeId,
        });
      }
    }
  } else {
    // Find all untitled variations
    variations = await findUntitledVariations();
  }

  if (variations.length === 0) {
    logger.info('No variations to repair');
    return {
      totalProcessed: 0,
      successful: 0,
      failed: 0,
      skipped: 0,
      results: [],
    };
  }

  // Warn if processing a large number of variations (quota concerns)
  if (variations.length > 100) {
    logger.warn('Processing large number of variations - YouTube API quota concerns', {
      count: variations.length,
      quotaRequired: variations.length,
      dailyQuota: 10000,
    });
  }

  const results: RepairResult[] = [];
  let successful = 0;
  let failed = 0;
  let skipped = 0;

  logger.info('Starting repair process', {
    totalVariations: variations.length,
  });

  // Process each variation with rate limiting
  for (let i = 0; i < variations.length; i++) {
    const item = variations[i];
    const result = await repairSingleVariation(item.variationId, item.creativeId);
    results.push(result);

    // Update statistics
    if (result.status === 'success') {
      successful++;
    } else if (result.status === 'failed') {
      failed++;
    } else {
      skipped++;
    }

    // Log progress every 10 variations
    if ((i + 1) % 10 === 0 || i === variations.length - 1) {
      logger.info('Repair progress', {
        processed: i + 1,
        total: variations.length,
        successful,
        failed,
        skipped,
        percentComplete: Math.round(((i + 1) / variations.length) * 100),
      });
    }

    // Rate limiting: wait 100ms between API calls
    if (i < variations.length - 1) {
      await delay(100);
    }
  }

  const summary: RepairSummary = {
    totalProcessed: variations.length,
    successful,
    failed,
    skipped,
    results,
  };

  logger.info('Repair process completed', {
    ...summary,
    successRate: variations.length > 0
      ? `${((successful / variations.length) * 100).toFixed(1)}%`
      : '0%',
  });

  return summary;
}
