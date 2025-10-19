/**
 * Ad Analysis Status Helper Functions
 * Provides utilities for checking which ads have completed analyses
 */

import { logger } from "@/lib/logger";
import type { Ad } from "@/lib/dashboard/types";
import * as adsRepository from "@/lib/db/repositories/ads";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";

/**
 * Get ads that have BOTH video analysis AND landing page analysis completed
 * Required for bulk analysis
 * @param competitorId - The competitor ID to filter by
 * @param adIds - Optional array of ad IDs to filter by
 * @returns Array of ads with full analysis
 */
export async function getAdsWithFullAnalysis(
  competitorId: string,
  adIds?: string[]
): Promise<Ad[]> {
  try {
    logger.info("Fetching ads with full analysis", { competitorId, adIds });

    // Get all ads for the competitor using the repository facade
    const allAds = await adsRepository.getByCompetitorId(competitorId);

    // Filter by adIds if provided
    const filteredAds = adIds && adIds.length > 0
      ? allAds.filter(ad => adIds.includes(ad.id))
      : allAds;

    // Filter ads that have both video and landing page analysis
    const adsWithFullAnalysis: Ad[] = [];

    for (const ad of filteredAds) {
      const videoAnalysis = await adInsightsRepository.getVideoAnalysisByAdId(
        ad.id,
        competitorId
      );
      const landingPageAnalysis =
        await adInsightsRepository.getLandingPageAnalysisByAdId(
          ad.id,
          competitorId
        );

      if (videoAnalysis && landingPageAnalysis) {
        adsWithFullAnalysis.push(ad);
      }
    }

    logger.info(
      `Found ${adsWithFullAnalysis.length} ads with full analysis out of ${filteredAds.length} total ads`
    );
    return adsWithFullAnalysis;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to get ads with full analysis", {
      competitorId,
      adIds,
      error,
      errorMessage,
    });
    throw error;
  }
}

/**
 * Get ads that have video analysis completed
 * Required for component analysis
 * @param competitorId - The competitor ID to filter by
 * @param adIds - Optional array of ad IDs to filter by
 * @returns Array of ads with video analysis
 */
export async function getAdsWithVideoAnalysis(
  competitorId: string,
  adIds?: string[]
): Promise<Ad[]> {
  try {
    logger.info("Fetching ads with video analysis", { competitorId, adIds });

    // Get all ads for the competitor using the repository facade
    const allAds = await adsRepository.getByCompetitorId(competitorId);

    // Filter by adIds if provided
    const filteredAds = adIds && adIds.length > 0
      ? allAds.filter(ad => adIds.includes(ad.id))
      : allAds;

    // Filter ads that have video analysis
    const adsWithVideoAnalysis: Ad[] = [];

    for (const ad of filteredAds) {
      const videoAnalysis = await adInsightsRepository.getVideoAnalysisByAdId(
        ad.id,
        competitorId
      );

      if (videoAnalysis) {
        adsWithVideoAnalysis.push(ad);
      }
    }

    logger.info(
      `Found ${adsWithVideoAnalysis.length} ads with video analysis out of ${filteredAds.length} total ads`
    );
    return adsWithVideoAnalysis;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to get ads with video analysis", {
      competitorId,
      adIds,
      error,
      errorMessage,
    });
    throw error;
  }
}

/**
 * Get analysis status for all landing pages
 * Returns a map of landing page URLs to their analysis completion status
 * @param competitorId - The competitor ID to filter by
 * @returns Map of landing page URL to boolean (true = analyzed, false = not analyzed)
 */
export async function getLandingPagesWithAnalysis(
  competitorId: string
): Promise<Map<string, boolean>> {
  try {
    logger.info("Fetching landing page analysis status", { competitorId });

    // Get all ads with landing pages for the competitor using the repository facade
    const allAds = await adsRepository.getByCompetitorId(competitorId);

    const landingPageStatus = new Map<string, boolean>();

    for (const ad of allAds) {
      if (ad.clickThroughUrl) {
        // Check if this landing page has analysis
        const landingPageAnalysis =
          await adInsightsRepository.getLandingPageAnalysisByAdId(
            ad.id,
            competitorId
          );

        // If we haven't seen this URL yet, or if we found analysis, update the map
        if (
          !landingPageStatus.has(ad.clickThroughUrl) ||
          landingPageAnalysis !== null
        ) {
          landingPageStatus.set(
            ad.clickThroughUrl,
            landingPageAnalysis !== null
          );
        }
      }
    }

    logger.info(
      `Found ${landingPageStatus.size} unique landing pages, ${Array.from(landingPageStatus.values()).filter(Boolean).length} with analysis`
    );
    return landingPageStatus;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to get landing page analysis status", {
      competitorId,
      error,
      errorMessage,
    });
    throw error;
  }
}

/**
 * Get multiple ads by their IDs
 * Helper function to fetch ads by an array of IDs
 * @param adIds - Array of ad IDs to fetch
 * @returns Array of ads
 */
export async function getAdsByIds(adIds: string[]): Promise<Ad[]> {
  try {
    if (adIds.length === 0) {
      return [];
    }

    logger.info("Fetching ads by IDs", { count: adIds.length });

    // Use Promise.all to fetch all ads in parallel
    const adPromises = adIds.map(id => adsRepository.getById(id));
    const results = await Promise.all(adPromises);

    // Filter out undefined results
    const result = results.filter((ad): ad is Ad => ad !== undefined);

    logger.info(`Found ${result.length} ads out of ${adIds.length} requested`);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to get ads by IDs", { adIds, error, errorMessage });
    throw error;
  }
}

/**
 * Check if an ad has video analysis
 * @param adId - The ad ID to check
 * @param competitorId - The competitor ID
 * @returns true if the ad has video analysis
 */
export async function hasVideoAnalysis(
  adId: string,
  competitorId: string
): Promise<boolean> {
  try {
    const videoAnalysis = await adInsightsRepository.getVideoAnalysisByAdId(
      adId,
      competitorId
    );
    return videoAnalysis !== null;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to check video analysis status", {
      adId,
      competitorId,
      error,
      errorMessage,
    });
    throw error;
  }
}

/**
 * Check if an ad has landing page analysis
 * @param adId - The ad ID to check
 * @param competitorId - The competitor ID
 * @returns true if the ad has landing page analysis
 */
export async function hasLandingPageAnalysis(
  adId: string,
  competitorId: string
): Promise<boolean> {
  try {
    const landingPageAnalysis =
      await adInsightsRepository.getLandingPageAnalysisByAdId(
        adId,
        competitorId
      );
    return landingPageAnalysis !== null;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to check landing page analysis status", {
      adId,
      competitorId,
      error,
      errorMessage,
    });
    throw error;
  }
}

/**
 * Check if an ad has full analysis (both video and landing page)
 * @param adId - The ad ID to check
 * @param competitorId - The competitor ID
 * @returns true if the ad has both analyses
 */
export async function hasFullAnalysis(
  adId: string,
  competitorId: string
): Promise<boolean> {
  try {
    const [hasVideo, hasLandingPage] = await Promise.all([
      hasVideoAnalysis(adId, competitorId),
      hasLandingPageAnalysis(adId, competitorId),
    ]);
    return hasVideo && hasLandingPage;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    logger.error("Failed to check full analysis status", {
      adId,
      competitorId,
      error,
      errorMessage,
    });
    throw error;
  }
}
