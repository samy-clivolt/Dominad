/**
 * Data transformation utilities for converting between normalized and legacy ad formats
 *
 * This provides backward compatibility during the migration from the deprecated `ads` table
 * to the normalized schema (`ad_creatives`, `ad_variations`, `ad_region_stats`).
 */

import type { Ad, AdPlatform, AdStatus, ApifyVariation, ApifyRegionStat, ApifySurfaceServingStat } from "@/lib/dashboard/types";
import type { CreativeWithDetails } from "@/lib/db/repositories/ad-creatives";
import type { NewAdCreative, NewAdVariation, NewAdRegionStat } from "@/lib/db/schema";
import { nanoid } from "nanoid";

/**
 * Transform a normalized Creative to legacy Ad format
 * Provides backward compatibility for UI components still using Ad interface
 *
 * @param creative - The normalized creative with variations and region stats
 * @returns Ad object in legacy format with enhanced data
 */
export function transformCreativeToAd(creative: CreativeWithDetails): Ad {
  // Extract first variation as primary title/description for legacy fields
  const primaryVariation = creative.variations[0];

  // Convert AdVariation[] to ApifyVariation[] for legacy format
  const variations: ApifyVariation[] = creative.variations.map((variation) => ({
    clickUrl: variation.clickThroughUrl || "",
    description: variation.description,
    logoUri: variation.imageUrl || undefined,
    headline: variation.headline,
    videoUrl: creative.videoUrl || undefined,
  }));

  // Convert AdRegionStat[] to ApifyRegionStat[] for legacy format
  const regionStats: ApifyRegionStat[] = creative.latestRegionStats.map((stat) => ({
    regionCode: stat.regionCode,
    regionName: stat.regionName,
    firstShown: stat.firstShown,
    lastShown: stat.lastShown,
    impressions: stat.impressionsLowerBound !== null && stat.impressionsUpperBound !== null
      ? {
          lowerBound: stat.impressionsLowerBound,
          upperBound: stat.impressionsUpperBound,
        }
      : undefined,
    surfaceServingStats: stat.surfaceStats as ApifySurfaceServingStat[] | undefined,
  }));

  return {
    id: creative.id,
    competitorId: creative.competitorId,
    title: primaryVariation?.headline || "Untitled",
    description: primaryVariation?.description || "",
    platform: creative.platform as AdPlatform,
    imageUrl: primaryVariation?.imageUrl || undefined,
    detectedDate: creative.detectedDate,
    firstSeenDate: creative.firstSeenDate,
    lastSeenDate: creative.lastSeenDate,
    status: creative.status as AdStatus,
    adType: creative.adType,
    targetKeywords: primaryVariation?.targetKeywords || undefined,
    clickThroughUrl: primaryVariation?.clickThroughUrl || undefined,
    previewUrl: creative.previewUrl,
    videoUrl: creative.videoUrl || undefined,
    impressionsLowerBound: creative.impressionsLowerBound ?? undefined,
    impressionsUpperBound: creative.impressionsUpperBound ?? undefined,
    regions: creative.regions || undefined,
    variations,
    regionStats,
  };
}

/**
 * Batch transformation from normalized creatives to legacy ads
 *
 * @param creatives - Array of normalized creatives with details
 * @returns Array of ads in legacy format
 */
export function transformCreativesToAds(creatives: CreativeWithDetails[]): Ad[] {
  return creatives.map(transformCreativeToAd);
}

/**
 * Transform legacy Ad to normalized schema format
 * Used for reverse transformation when importing legacy data or creating new ads
 *
 * @param ad - Legacy ad object
 * @returns Object containing normalized creative, variations, and region stats
 */
export function transformAdToCreative(ad: Partial<Ad> & { id: string; competitorId: string }): {
  creative: NewAdCreative;
  variations: NewAdVariation[];
  regionStats: NewAdRegionStat[];
} {
  // Create the creative record
  const creative: NewAdCreative = {
    id: ad.id,
    competitorId: ad.competitorId,
    advertiserId: ad.id, // Use ad ID as fallback for advertiser ID
    advertiserName: ad.title || "Unknown Advertiser",
    format: determineFormat(ad.adType, ad.videoUrl),
    platform: (ad.platform || "Google Search") as string,
    previewUrl: ad.previewUrl || ad.imageUrl || "",
    videoUrl: ad.videoUrl || undefined,
    adType: ad.adType || "text",
    firstSeenDate: ad.firstSeenDate || new Date().toISOString(),
    lastSeenDate: ad.lastSeenDate || new Date().toISOString(),
    detectedDate: ad.detectedDate || new Date().toISOString(),
    status: (ad.status || "Active") as string,
    impressionsLowerBound: ad.impressionsLowerBound || undefined,
    impressionsUpperBound: ad.impressionsUpperBound || undefined,
    regions: ad.regions || [],
  };

  // Create variations from legacy data
  const variations: NewAdVariation[] = [];

  // If variations exist in the legacy format, use them
  if (ad.variations && ad.variations.length > 0) {
    for (const variation of ad.variations) {
      variations.push({
        id: `${ad.id}-${nanoid(8)}`,
        creativeId: ad.id,
        headline: variation.headline || 'Untitled Ad',
        description: variation.description || '',
        clickThroughUrl: variation.clickUrl || undefined,
        imageUrl: variation.logoUri || undefined,
        targetKeywords: ad.targetKeywords || [],
        firstSeenDate: ad.firstSeenDate || new Date().toISOString(),
        lastSeenDate: ad.lastSeenDate || new Date().toISOString(),
        status: (ad.status || "Active") as string,
      });
    }
  } else {
    // Create a single variation from legacy title/description
    variations.push({
      id: `${ad.id}-${nanoid(8)}`,
      creativeId: ad.id,
      headline: ad.title || "Untitled",
      description: ad.description || "",
      clickThroughUrl: ad.clickThroughUrl || undefined,
      imageUrl: ad.imageUrl || undefined,
      targetKeywords: ad.targetKeywords || [],
      firstSeenDate: ad.firstSeenDate || new Date().toISOString(),
      lastSeenDate: ad.lastSeenDate || new Date().toISOString(),
      status: (ad.status || "Active") as string,
    });
  }

  // Create region stats from legacy data
  const regionStats: NewAdRegionStat[] = [];
  const snapshotDate = new Date().toISOString();

  if (ad.regionStats && ad.regionStats.length > 0) {
    for (const stat of ad.regionStats) {
      regionStats.push({
        id: nanoid(),
        creativeId: ad.id,
        regionCode: stat.regionCode,
        regionName: stat.regionName,
        firstShown: stat.firstShown || ad.firstSeenDate || new Date().toISOString().split("T")[0],
        lastShown: stat.lastShown || ad.lastSeenDate || new Date().toISOString().split("T")[0],
        impressionsLowerBound: stat.impressions?.lowerBound,
        impressionsUpperBound: stat.impressions?.upperBound,
        snapshotDate,
        surfaceStats: stat.surfaceServingStats ? JSON.stringify(stat.surfaceServingStats) : undefined,
      });
    }
  } else if (ad.regions && ad.regions.length > 0) {
    // Create basic region stats from regions array
    for (const regionCode of ad.regions) {
      regionStats.push({
        id: nanoid(),
        creativeId: ad.id,
        regionCode,
        regionName: regionCode, // Use code as name if not available
        firstShown: ad.firstSeenDate?.split("T")[0] || new Date().toISOString().split("T")[0],
        lastShown: ad.lastSeenDate?.split("T")[0] || new Date().toISOString().split("T")[0],
        impressionsLowerBound: ad.impressionsLowerBound,
        impressionsUpperBound: ad.impressionsUpperBound,
        snapshotDate,
      });
    }
  }

  return {
    creative,
    variations,
    regionStats,
  };
}

/**
 * Determine the creative format based on ad type and video URL
 */
function determineFormat(adType?: string, videoUrl?: string): "TEXT" | "IMAGE" | "VIDEO" {
  if (videoUrl || adType === "video") {
    return "VIDEO";
  }
  if (adType === "image" || adType === "display" || adType === "banner") {
    return "IMAGE";
  }
  return "TEXT";
}
