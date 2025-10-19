/**
 * Apify Data Transformer
 *
 * Transforms data from the Apify Google Ads scraper API into the internal Ad format.
 * Handles variations, platform extraction, impressions calculation, and preview images.
 * Prioritizes previewUrl (full ad preview) over logoUri (base64 logo) for imageUrl mapping.
 *
 * NEW: Also supports normalized schema transformation for ad_creatives, ad_variations, and ad_region_stats.
 */

import type { Ad, ApifyVariation } from './types';
import type { NewAdCreative, NewAdVariation, NewAdRegionStat } from '@/lib/db/schema';
import { extractYouTubeVideoId, generateYouTubeThumbnailUrl, isYouTubeUrl, isYouTubeWatchUrl } from './youtube-utils';
import { generateVariationId } from './creative-utils';
import { nanoid } from 'nanoid';

/**
 * Impressions range as returned by Apify
 */
interface ApifyImpressions {
  lowerBound: number;
  upperBound: number;
}

/**
 * Platform/surface serving statistics
 */
interface ApifySurfaceServingStat {
  surfaceCode: string; // e.g., "SEARCH", "YOUTUBE"
  surfaceName: string; // e.g., "Google Search", "YouTube"
  impressions: ApifyImpressions;
}

/**
 * Regional statistics for an ad creative
 */
interface ApifyRegionStat {
  regionCode: string; // ISO country code (e.g., "FR", "BE")
  regionName: string; // Full region name (e.g., "France", "Belgium")
  firstShown?: string; // Date in YYYY-MM-DD format - Optional
  lastShown?: string; // Date in YYYY-MM-DD format - Optional
  impressions?: ApifyImpressions; // Optional - may be missing for some creatives (especially video ads)
  surfaceServingStats?: ApifySurfaceServingStat[]; // Optional - may be missing
}


/**
 * Main Apify creative object representing a single ad creative
 */
export interface ApifyCreative {
  advertiserId: string; // Google Advertiser ID (e.g., "AR07273534039263281153")
  advertiserName: string; // Advertiser name
  creativeId: string; // Google Creative ID (e.g., "CR12724813613471105025")
  creativeRegions: string[]; // List of region names where ad is shown
  format: string; // Ad format: "TEXT", "IMAGE", or "VIDEO"
  lastShown: string; // ISO date string
  previewUrl: string; // URL to ad preview
  regionStats: ApifyRegionStat[];
  startUrl: string; // Original URL used for scraping
  variations: ApifyVariation[];
}

/**
 * Maps Apify format types to internal ad types
 */
const formatToAdType = (format: string): string => {
  const formatMap: Record<string, string> = {
    TEXT: 'text',
    IMAGE: 'image',
    VIDEO: 'video',
  };
  return formatMap[format] || format.toLowerCase();
};


/**
 * Extracts the primary platform from region stats
 * Selects the platform with the highest total impressions across all regions
 *
 * NOTE: Defaults to "YouTube" since our scraper is configured to fetch YouTube-only ads.
 * If surfaceServingStats is missing, we still trust it's YouTube data based on URL filtering.
 */
const extractPrimaryPlatform = (regionStats: ApifyRegionStat[]): string => {
  const platformImpressions: Record<string, number> = {};

  // Aggregate impressions by platform across all regions
  regionStats.forEach((regionStat) => {
    // Check if surfaceServingStats exists and is an array
    if (!regionStat.surfaceServingStats || !Array.isArray(regionStat.surfaceServingStats)) {
      // Don't warn - this is common for YouTube video ads without impression data
      return; // Skip this region
    }

    regionStat.surfaceServingStats.forEach((surface) => {
      const avg =
        (surface.impressions.lowerBound + surface.impressions.upperBound) / 2;
      platformImpressions[surface.surfaceName] =
        (platformImpressions[surface.surfaceName] || 0) + avg;
    });
  });

  // Find platform with highest impressions
  let maxPlatform = 'YouTube'; // Default to YouTube since we filter for YouTube-only ads
  let maxImpressions = 0;

  Object.entries(platformImpressions).forEach(([platform, impressions]) => {
    if (impressions > maxImpressions) {
      maxImpressions = impressions;
      maxPlatform = platform;
    }
  });

  return maxPlatform;
};

/**
 * Finds the earliest firstShown date from region stats
 */
const findEarliestDate = (regionStats: ApifyRegionStat[]): string => {
  if (regionStats.length === 0) return new Date().toISOString();

  const dates = regionStats
    .map((stat) => stat.firstShown ? new Date(stat.firstShown).getTime() : null)
    .filter((date): date is number => date !== null);

  if (dates.length === 0) return new Date().toISOString();

  const earliest = Math.min(...dates);
  return new Date(earliest).toISOString();
};

/**
 * Finds the latest lastShown date from region stats
 */
const findLatestDate = (regionStats: ApifyRegionStat[]): string => {
  if (regionStats.length === 0) return new Date().toISOString();

  const dates = regionStats
    .map((stat) => stat.lastShown ? new Date(stat.lastShown).getTime() : null)
    .filter((date): date is number => date !== null);

  if (dates.length === 0) return new Date().toISOString();

  const latest = Math.max(...dates);
  return new Date(latest).toISOString();
};

/**
 * Transforms a single Apify creative into one or more Ad objects
 * Creates one Ad per variation to show all ad variants
 *
 * IMPORTANT: Only processes VIDEO format ads from YouTube platform.
 * Platform validation is lenient since URL-level filtering already ensures YouTube-only results.
 *
 * @param creative - The Apify creative object
 * @param competitorId - The internal competitor ID
 * @returns Array of Ad objects (one per variation), or empty array if creative is filtered out
 */
export function transformApifyCreativeToAds(
  creative: ApifyCreative,
  competitorId: string
): Ad[] {
  // For VIDEO format, validate YouTube watch URL exists (required for fetching video metadata)
  if (creative.format === 'VIDEO') {
    const firstVariationVideoUrl = creative.variations[0]?.videoUrl;
    if (!isYouTubeWatchUrl(firstVariationVideoUrl)) {
      console.warn(`Skipping video creative without valid YouTube watch URL: ${creative.creativeId}`, {
        creativeId: creative.creativeId,
        videoUrl: firstVariationVideoUrl || 'null',
        reason: 'Missing or invalid YouTube watch URL - cannot fetch video metadata',
      });
      return []; // Return empty array for video creatives without valid YouTube URLs
    }
  }

  // Extract platform (defaults to YouTube for our use case)
  const platform = extractPrimaryPlatform(creative.regionStats);

  const firstSeenDate = findEarliestDate(creative.regionStats);
  const lastSeenDate = findLatestDate(creative.regionStats);
  const adType = formatToAdType(creative.format);

  // Extract YouTube video URL and thumbnail for VIDEO ads
  let youtubeVideoUrl: string | undefined;
  let youtubeThumbnailUrl: string | undefined;

  if (creative.format === 'VIDEO' && creative.variations.length > 0) {
    // Get videoUrl from first variation (all variations typically share the same video)
    const firstVariationVideoUrl = creative.variations[0].videoUrl;

    if (firstVariationVideoUrl && isYouTubeUrl(firstVariationVideoUrl)) {
      const videoId = extractYouTubeVideoId(firstVariationVideoUrl);

      if (videoId) {
        youtubeVideoUrl = firstVariationVideoUrl;
        youtubeThumbnailUrl = generateYouTubeThumbnailUrl(videoId, 'hqdefault');

        console.info('Extracted YouTube video data', {
          creativeId: creative.creativeId,
          videoId,
          videoUrl: youtubeVideoUrl,
          thumbnailUrl: youtubeThumbnailUrl,
        });
      }
    }
  }

  // Extract impression bounds for metadata
  const totalLowerBound = creative.regionStats.reduce(
    (sum, stat) => {
      // Check if impressions data is valid
      if (!stat.impressions || typeof stat.impressions.lowerBound !== 'number' || typeof stat.impressions.upperBound !== 'number') {
        console.warn(`Missing or invalid impressions data for region ${stat.regionCode}`, {
          regionName: stat.regionName,
          creativeId: creative.creativeId,
        });
        return sum; // Skip this region's data
      }
      return sum + stat.impressions.lowerBound;
    },
    0
  );
  const totalUpperBound = creative.regionStats.reduce(
    (sum, stat) => {
      // Check if impressions data is valid
      if (!stat.impressions || typeof stat.impressions.lowerBound !== 'number' || typeof stat.impressions.upperBound !== 'number') {
        return sum; // Skip this region's data (warning already logged above)
      }
      return sum + stat.impressions.upperBound;
    },
    0
  );

  // Extract unique region codes
  const regions = creative.regionStats.map((stat) => stat.regionCode);

  // Filter out variations without headlines for non-VIDEO formats
  const validVariations = creative.variations.filter((variation) => {
    // For VIDEO format, we don't require headlines since video is primary content
    if (creative.format === 'VIDEO') {
      return true;
    }

    // For IMAGE and TEXT formats, must have a headline
    const hasHeadline = variation.headline && variation.headline.trim() !== '';

    if (!hasHeadline) {
      console.warn(`Filtering out variation without headline in creative ${creative.creativeId}`, {
        creativeId: creative.creativeId,
        format: creative.format,
        variation: {
          headline: variation.headline,
          description: variation.description || variation.body,
          imageUrl: variation.imageUrl,
        },
      });
    }

    return hasHeadline;
  });

  // If no valid variations remain, return empty array
  if (validVariations.length === 0) {
    console.error(`No valid variations with headlines for creative ${creative.creativeId}`, {
      creativeId: creative.creativeId,
      originalVariationCount: creative.variations.length,
      format: creative.format,
    });
    return []; // Skip this creative entirely
  }

  // Create ONE Ad per creative, using the first variation for primary content
  const firstVariation = validVariations[0];

  // Use body as fallback for description
  const description = firstVariation.description || firstVariation.body || '';

  // Determine imageUrl based on format - always prioritize first variation's imageUrl
  let imageUrl: string | undefined;

  if (creative.format === 'VIDEO') {
    // For VIDEO: Use YouTube thumbnail if available
    imageUrl = youtubeThumbnailUrl || creative.previewUrl;
    console.info(`VIDEO ad using thumbnail: ${imageUrl}`, {
      creativeId: creative.creativeId,
      youtubeThumbnailUrl,
      previewUrl: creative.previewUrl,
    });
  } else if (creative.format === 'IMAGE') {
    // For IMAGE: Prioritize first variation's imageUrl (from Google TPC CDN)
    // Store original URL - proxy will be applied at display time
    imageUrl = firstVariation.imageUrl || creative.previewUrl;

    console.info(`IMAGE ad using imageUrl from first variation`, {
      creativeId: creative.creativeId,
      variationImageUrl: firstVariation.imageUrl,
      previewUrl: creative.previewUrl,
      selectedUrl: imageUrl,
    });
  } else if (creative.format === 'TEXT') {
    // For TEXT: Prioritize variation.imageUrl over previewUrl
    // Store original URL - proxy will be applied at display time
    imageUrl = firstVariation.imageUrl || creative.previewUrl || firstVariation.logoUri;

    console.info(`TEXT ad using original URL`, {
      creativeId: creative.creativeId,
      variationImageUrl: firstVariation.imageUrl,
      originalPreviewUrl: creative.previewUrl,
      logoUri: firstVariation.logoUri,
      selectedUrl: imageUrl,
    });
  } else {
    // For other formats: Use previewUrl or logoUri as fallback
    imageUrl = creative.previewUrl || firstVariation.logoUri || undefined;
  }

  return [{
    id: creative.creativeId,
    competitorId,
    title: firstVariation.headline || 'Untitled Ad',
    description: description,
    platform: platform as 'Google Search' | 'Google Display' | 'YouTube' | 'Facebook' | 'Instagram' | 'LinkedIn',
    imageUrl: imageUrl,
    detectedDate: creative.lastShown,
    firstSeenDate,
    lastSeenDate,
    status: 'Active' as const,
    adType,
    targetKeywords: [], // Not provided by Apify
    clickThroughUrl: firstVariation.clickUrl || '',
    previewUrl: creative.previewUrl,
    videoUrl: youtubeVideoUrl, // Add YouTube video URL
    impressionsLowerBound: totalLowerBound,
    impressionsUpperBound: totalUpperBound,
    regions,
    variations: validVariations, // Use filtered variations
    regionStats: creative.regionStats, // Preserve raw region stats data
  }];
}

/**
 * Transforms the complete Apify response into an array of Ad objects
 *
 * @param apifyItems - Array of creative objects from Apify
 * @param competitorId - The internal competitor ID
 * @returns Flattened array of all Ad objects
 */
export function transformApifyResponseToAds(
  apifyItems: ApifyCreative[],
  competitorId: string
): Ad[] {
  try {
    const allAds: Ad[] = [];

    apifyItems.forEach((creative) => {
      try {
        const ads = transformApifyCreativeToAds(creative, competitorId);
        allAds.push(...ads);
      } catch (error) {
        console.error(
          `Error transforming creative ${creative.creativeId}:`,
          {
            creativeName: creative.advertiserName,
            format: creative.format,
            variationCount: creative.variations?.length || 0,
            regionCount: creative.regionStats?.length || 0,
            error: error instanceof Error ? error.message : error,
          }
        );
        // Continue processing other creatives even if one fails
      }
    });

    return allAds;
  } catch (error) {
    console.error('Error transforming Apify response:', error);
    throw new Error('Failed to transform Apify data to Ad format');
  }
}

/**
 * Transformed data for normalized schema
 */
export interface TransformedCreativeData {
  creative: NewAdCreative;
  variations: NewAdVariation[];
  regionStats: NewAdRegionStat[];
}

/**
 * NEW: Transform Apify creative to normalized schema structure
 *
 * This is the new approach that eliminates data duplication by separating
 * creatives, variations, and region stats into separate entities.
 *
 * @param creative - The Apify creative object
 * @param competitorId - The internal competitor ID
 * @returns Structured object with creative, variations, and regionStats
 */
export function transformApifyCreative(
  creative: ApifyCreative,
  competitorId: string
): TransformedCreativeData {
  // Process all formats (TEXT, IMAGE, VIDEO)
  const validFormats = ['TEXT', 'IMAGE', 'VIDEO'];
  if (!validFormats.includes(creative.format)) {
    console.warn(`Skipping unsupported format creative: ${creative.creativeId}`, {
      format: creative.format,
      creativeId: creative.creativeId,
    });
    throw new Error(`Unsupported format for creative: ${creative.creativeId}`);
  }

  // For VIDEO format, validate YouTube watch URL exists
  if (creative.format === 'VIDEO') {
    const firstVariationVideoUrl = creative.variations[0]?.videoUrl;
    if (!isYouTubeWatchUrl(firstVariationVideoUrl)) {
      console.warn(`Skipping video creative without valid YouTube watch URL: ${creative.creativeId}`, {
        creativeId: creative.creativeId,
        videoUrl: firstVariationVideoUrl || 'null',
        reason: 'Missing or invalid YouTube watch URL - cannot fetch video metadata',
      });
      throw new Error(`Video creative ${creative.creativeId} missing valid YouTube watch URL`);
    }
  }

  // Extract platform (defaults to YouTube for our use case)
  const platform = extractPrimaryPlatform(creative.regionStats);

  const firstSeenDate = findEarliestDate(creative.regionStats);
  const lastSeenDate = findLatestDate(creative.regionStats);
  const adType = formatToAdType(creative.format);

  // Extract YouTube video URL for VIDEO ads
  let youtubeVideoUrl: string | undefined;

  if (creative.format === 'VIDEO' && creative.variations.length > 0) {
    // Get videoUrl from first variation (all variations typically share the same video)
    const firstVariationVideoUrl = creative.variations[0].videoUrl;

    if (firstVariationVideoUrl && isYouTubeUrl(firstVariationVideoUrl)) {
      const videoId = extractYouTubeVideoId(firstVariationVideoUrl);

      if (videoId) {
        youtubeVideoUrl = firstVariationVideoUrl;

        console.info('Extracted YouTube video data', {
          creativeId: creative.creativeId,
          videoId,
          videoUrl: youtubeVideoUrl,
        });
      }
    }
  }

  // Calculate total impression bounds
  const totalLowerBound = creative.regionStats.reduce((sum, stat) => {
    if (!stat.impressions || typeof stat.impressions.lowerBound !== 'number') {
      return sum;
    }
    return sum + stat.impressions.lowerBound;
  }, 0);

  const totalUpperBound = creative.regionStats.reduce((sum, stat) => {
    if (!stat.impressions || typeof stat.impressions.upperBound !== 'number') {
      return sum;
    }
    return sum + stat.impressions.upperBound;
  }, 0);

  // Extract unique region codes
  const regions = creative.regionStats.map((stat) => stat.regionCode);

  // 1. Create creative entity
  const newCreative: NewAdCreative = {
    id: creative.creativeId,
    competitorId,
    advertiserId: creative.advertiserId,
    advertiserName: creative.advertiserName,
    format: creative.format,
    platform,
    previewUrl: creative.previewUrl,
    videoUrl: youtubeVideoUrl,
    adType,
    firstSeenDate,
    lastSeenDate,
    detectedDate: creative.lastShown,
    status: 'Active',
    impressionsLowerBound: totalLowerBound,
    impressionsUpperBound: totalUpperBound,
    regions,
  };

  // 2. Create variation entities (one per variation)
  // Filter out variations without headlines
  const validVariations = creative.variations.filter((variation) => {
    // Must have a headline (not null, undefined, or empty string)
    const hasHeadline = variation.headline && variation.headline.trim() !== '';

    if (!hasHeadline) {
      console.warn(`Filtering out variation without headline in creative ${creative.creativeId}`, {
        creativeId: creative.creativeId,
        variation: {
          headline: variation.headline,
          description: variation.description || variation.body,
          imageUrl: variation.imageUrl,
        },
      });
    }

    return hasHeadline;
  });

  // If no valid variations remain after filtering, throw error
  if (validVariations.length === 0) {
    console.error(`No valid variations with headlines for creative ${creative.creativeId}`, {
      creativeId: creative.creativeId,
      originalVariationCount: creative.variations.length,
      format: creative.format,
    });
    throw new Error(`Creative ${creative.creativeId} has no variations with headlines`);
  }

  const newVariations: NewAdVariation[] = validVariations.map((variation) => {
    // Use body as fallback for description
    const description = variation.description || variation.body || '';

    // Generate stable ID based on content hash
    const variationId = generateVariationId(
      creative.creativeId,
      variation.headline || '',
      description
    );

    // Determine imageUrl based on format
    let imageUrl: string | undefined;

    if (creative.format === 'VIDEO') {
      // For VIDEO: Use YouTube thumbnail if available
      if (youtubeVideoUrl && isYouTubeUrl(youtubeVideoUrl)) {
        const videoId = extractYouTubeVideoId(youtubeVideoUrl);
        if (videoId) {
          imageUrl = generateYouTubeThumbnailUrl(videoId, 'hqdefault');
        }
      }
      // Fallback to previewUrl if no YouTube thumbnail
      imageUrl = imageUrl || creative.previewUrl;
    } else if (creative.format === 'IMAGE') {
      // For IMAGE: Prioritize variation's imageUrl (from Google TPC), then previewUrl
      // variation.imageUrl contains the actual ad image from Google TPC
      // Store original URL - proxy will be applied at display time
      imageUrl = variation.imageUrl || creative.previewUrl;

      // Log the image URL being used for debugging
      console.info(`IMAGE ad using original URL: ${imageUrl}`, {
        creativeId: creative.creativeId,
        variationImageUrl: variation.imageUrl,
        previewUrl: creative.previewUrl,
      });
    } else if (creative.format === 'TEXT') {
      // For TEXT: Prioritize variation.imageUrl over previewUrl
      // Store original URL - proxy will be applied at display time
      imageUrl = variation.imageUrl || creative.previewUrl || undefined;
    }

    return {
      id: variationId,
      creativeId: creative.creativeId,
      headline: variation.headline!.trim(), // Safe to use ! since we filtered above
      description: description,
      clickThroughUrl: variation.clickUrl || '',
      imageUrl: imageUrl,
      targetKeywords: [], // Not provided by Apify
      firstSeenDate,
      lastSeenDate,
      status: 'Active',
    };
  });

  // 3. Create region stats entities (one per region)
  const snapshotDate = new Date().toISOString();
  const newRegionStats: NewAdRegionStat[] = creative.regionStats.map((regionStat) => ({
    id: nanoid(),
    creativeId: creative.creativeId,
    regionCode: regionStat.regionCode,
    regionName: regionStat.regionName,
    firstShown: regionStat.firstShown || firstSeenDate,
    lastShown: regionStat.lastShown || lastSeenDate,
    impressionsLowerBound: regionStat.impressions?.lowerBound,
    impressionsUpperBound: regionStat.impressions?.upperBound,
    snapshotDate,
    surfaceStats: regionStat.surfaceServingStats
      ? JSON.stringify(regionStat.surfaceServingStats)
      : undefined,
  }));

  return {
    creative: newCreative,
    variations: newVariations,
    regionStats: newRegionStats,
  };
}

/**
 * NEW: Transform complete Apify response to normalized schema structure
 *
 * @param apifyItems - Array of creative objects from Apify
 * @param competitorId - The internal competitor ID
 * @returns Array of transformed creative data
 */
export function transformApifyResponseToNormalizedSchema(
  apifyItems: ApifyCreative[],
  competitorId: string
): TransformedCreativeData[] {
  try {
    const allTransformed: TransformedCreativeData[] = [];

    apifyItems.forEach((creative) => {
      try {
        const transformed = transformApifyCreative(creative, competitorId);
        allTransformed.push(transformed);
      } catch (error) {
        console.error(
          `Error transforming creative ${creative.creativeId}:`,
          {
            creativeName: creative.advertiserName,
            format: creative.format,
            variationCount: creative.variations?.length || 0,
            regionCount: creative.regionStats?.length || 0,
            error: error instanceof Error ? error.message : error,
          }
        );
        // Continue processing other creatives even if one fails
      }
    });

    return allTransformed;
  } catch (error) {
    console.error('Error transforming Apify response to normalized schema:', error);
    throw new Error('Failed to transform Apify data to normalized schema');
  }
}
