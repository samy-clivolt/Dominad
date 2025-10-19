import { eq, and } from "drizzle-orm";
import { db } from "../client";
import { adInsights, type AdInsight, type NewAdInsight } from "../schema";
import { logger } from "../../logger";
import type { VideoAnalysisResult, LandingPageAnalysisResult, ImageAdAnalysisResult, TextAdAnalysisResult } from "../../dashboard/types";
import { nanoid } from "nanoid";
import * as competitorsRepo from "./competitors";

/**
 * Repository for ad insight CRUD operations
 */

/**
 * Get ad insights by competitor ID
 */
export const getByCompetitorId = async (competitorId: string): Promise<AdInsight[]> => {
  try {
    logger.info(`Fetching ad insights for competitor ID: ${competitorId}`);
    const result = await db
      .select()
      .from(adInsights)
      .where(eq(adInsights.competitorId, competitorId));
    logger.info(`Found ${result.length} ad insights for competitor ID: ${competitorId}`);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch ad insights for competitor ID: ${competitorId}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Get an ad insight by ID
 */
export const getById = async (id: string): Promise<AdInsight | undefined> => {
  try {
    logger.info(`Fetching ad insight with ID: ${id}`);
    const result = await db.select().from(adInsights).where(eq(adInsights.id, id));
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch ad insight with ID: ${id}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Create a new ad insight
 */
export const create = async (data: NewAdInsight): Promise<AdInsight> => {
  try {
    logger.info("Creating new ad insight", {
      metricName: data.metricName,
      competitorId: data.competitorId,
    });
    const result = await db.insert(adInsights).values(data).returning();
    logger.info(`Ad insight created with ID: ${result[0].id}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create ad insight", { error, errorMessage, data });
    throw error;
  }
};

/**
 * Create multiple ad insights
 */
export const createMany = async (data: NewAdInsight[]): Promise<AdInsight[]> => {
  try {
    logger.info(`Creating ${data.length} ad insights`);
    const result = await db.insert(adInsights).values(data).returning();
    logger.info(`${result.length} ad insights created successfully`);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create multiple ad insights", { error, errorMessage, count: data.length });
    throw error;
  }
};

/**
 * Delete an ad insight
 */
export const remove = async (id: string): Promise<boolean> => {
  try {
    logger.info(`Deleting ad insight with ID: ${id}`);
    const result = await db.delete(adInsights).where(eq(adInsights.id, id)).returning();

    if (result.length === 0) {
      logger.warn(`Ad insight not found with ID: ${id}`);
      return false;
    }

    logger.info(`Ad insight deleted with ID: ${id}`);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to delete ad insight with ID: ${id}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Get insights by category
 */
export const getByCategory = async (
  competitorId: string,
  category: string
): Promise<AdInsight[]> => {
  try {
    logger.info(
      `Fetching ad insights for competitor ID: ${competitorId} and category: ${category}`
    );
    const result = await db
      .select()
      .from(adInsights)
      .where(and(
        eq(adInsights.competitorId, competitorId),
        eq(adInsights.category, category)
      ));
    logger.info(
      `Found ${result.length} ad insights for competitor ID: ${competitorId} and category: ${category}`
    );
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(
      `Failed to fetch ad insights for competitor ID: ${competitorId} and category: ${category}`,
      { error, errorMessage }
    );
    throw error;
  }
};

/**
 * Get video analysis insight by ad/creative ID
 * Returns the AI video analysis for a specific ad
 */
export const getVideoAnalysisByAdId = async (
  adId: string,
  competitorId: string
): Promise<AdInsight | null> => {
  try {
    logger.info(`Fetching video analysis for ad ID: ${adId}`);
    const result = await db
      .select()
      .from(adInsights)
      .where(and(
        eq(adInsights.competitorId, competitorId),
        eq(adInsights.category, "ai-marketing-analysis"),
        eq(adInsights.metricName, `video-analysis-${adId}`)
      ))
      .limit(1);

    if (result.length === 0) {
      logger.info(`No video analysis found for ad ID: ${adId}`);
      return null;
    }

    logger.info(`Found video analysis for ad ID: ${adId}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch video analysis for ad ID: ${adId}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Create a video analysis insight
 * Stores AI-powered marketing analysis of a video ad
 */
export const createVideoAnalysisInsight = async (
  adId: string,
  competitorId: string,
  analysis: VideoAnalysisResult
): Promise<AdInsight> => {
  try {
    logger.info("Creating video analysis insight", {
      adId,
      competitorId,
    });

    const insight: NewAdInsight = {
      id: nanoid(),
      competitorId,
      metricName: `video-analysis-${adId}`,
      value: 1, // Indicates analysis complete
      previousValue: 0,
      trend: "up",
      period: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
      category: "ai-marketing-analysis",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      aiAnalysis: analysis as any, // Type assertion for JSON field
    };

    const result = await db.insert(adInsights).values(insight).returning();
    logger.info(`Video analysis insight created with ID: ${result[0].id}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create video analysis insight", { error, errorMessage, adId, competitorId });
    throw error;
  }
};

/**
 * Get landing page analysis insight by ad/creative ID
 * Returns the AI landing page analysis for a specific ad
 */
export const getLandingPageAnalysisByAdId = async (
  adId: string,
  competitorId: string
): Promise<AdInsight | null> => {
  try {
    logger.info(`Fetching landing page analysis for ad ID: ${adId}`);
    const result = await db
      .select()
      .from(adInsights)
      .where(and(
        eq(adInsights.competitorId, competitorId),
        eq(adInsights.category, "landing-page-analysis"),
        eq(adInsights.metricName, `landing-page-${adId}`)
      ))
      .limit(1);

    if (result.length === 0) {
      logger.info(`No landing page analysis found for ad ID: ${adId}`);
      return null;
    }

    logger.info(`Found landing page analysis for ad ID: ${adId}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch landing page analysis for ad ID: ${adId}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Create a landing page analysis insight
 * Stores AI-powered marketing analysis of an ad landing page
 */
export const createLandingPageAnalysisInsight = async (
  adId: string,
  competitorId: string,
  analysis: LandingPageAnalysisResult
): Promise<AdInsight> => {
  try {
    logger.info("Creating landing page analysis insight", {
      adId,
      competitorId,
    });

    const insight: NewAdInsight = {
      id: nanoid(),
      competitorId,
      metricName: `landing-page-${adId}`,
      value: 1, // Indicates analysis complete
      previousValue: 0,
      trend: "up",
      period: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
      category: "landing-page-analysis",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      landingPageAnalysis: analysis as any, // Type assertion for JSON field
    };

    const result = await db.insert(adInsights).values(insight).returning();
    logger.info(`Landing page analysis insight created with ID: ${result[0].id}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create landing page analysis insight", { error, errorMessage, adId, competitorId });
    throw error;
  }
};

/**
 * Get image ad analysis insight by ad/creative ID
 * Returns the AI image analysis for a specific ad
 */
export const getImageAnalysisByAdId = async (
  adId: string,
  competitorId: string
): Promise<AdInsight | null> => {
  try {
    logger.info(`Fetching image analysis for ad ID: ${adId}`);
    const result = await db
      .select()
      .from(adInsights)
      .where(and(
        eq(adInsights.competitorId, competitorId),
        eq(adInsights.category, "image-ad-analysis"),
        eq(adInsights.metricName, `image-analysis-${adId}`)
      ))
      .limit(1);

    if (result.length === 0) {
      logger.info(`No image analysis found for ad ID: ${adId}`);
      return null;
    }

    logger.info(`Found image analysis for ad ID: ${adId}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch image analysis for ad ID: ${adId}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Create an image ad analysis insight
 * Stores AI-powered marketing analysis of an image ad
 */
export const createImageAnalysisInsight = async (
  adId: string,
  competitorId: string,
  analysis: ImageAdAnalysisResult,
  userId: string
): Promise<AdInsight> => {
  try {
    logger.info("Creating image analysis insight", {
      adId,
      competitorId,
    });

    const insight: NewAdInsight = {
      id: nanoid(),
      competitorId,
      metricName: `image-analysis-${adId}`,
      value: 1, // Indicates analysis complete
      previousValue: 0,
      trend: "up",
      period: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
      category: "image-ad-analysis",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      imageAnalysis: analysis as any, // Type assertion for JSON field
    };

    const result = await db.insert(adInsights).values(insight).returning();
    logger.info(`Image analysis insight created with ID: ${result[0].id}`);

    // Update the competitor's last analysis date
    logger.info("About to update competitor last analysis date", { competitorId, userId });
    try {
      await competitorsRepo.updateLastAnalysisDate(competitorId, userId);
      logger.info("Successfully updated competitor last analysis date", { competitorId, userId });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error("Failed to update competitor last analysis date after image analysis", {
        error,
        errorMessage,
        competitorId,
        userId,
      });
    }

    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create image analysis insight", { error, errorMessage, adId, competitorId });
    throw error;
  }
};

/**
 * Get text ad analysis insight by ad/creative ID
 * Returns the AI text analysis for a specific ad
 */
export const getTextAnalysisByAdId = async (
  adId: string,
  competitorId: string
): Promise<AdInsight | null> => {
  try {
    logger.info(`Fetching text analysis for ad ID: ${adId}`);
    const result = await db
      .select()
      .from(adInsights)
      .where(and(
        eq(adInsights.competitorId, competitorId),
        eq(adInsights.category, "text-ad-analysis"),
        eq(adInsights.metricName, `text-analysis-${adId}`)
      ))
      .limit(1);

    if (result.length === 0) {
      logger.info(`No text analysis found for ad ID: ${adId}`);
      return null;
    }

    logger.info(`Found text analysis for ad ID: ${adId}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch text analysis for ad ID: ${adId}`, { error, errorMessage });
    throw error;
  }
};

/**
 * Create a text ad analysis insight
 * Stores AI-powered marketing analysis of a text ad
 */
export const createTextAnalysisInsight = async (
  adId: string,
  competitorId: string,
  analysis: TextAdAnalysisResult,
  userId: string
): Promise<AdInsight> => {
  try {
    logger.info("Creating text analysis insight", {
      adId,
      competitorId,
    });

    const insight: NewAdInsight = {
      id: nanoid(),
      competitorId,
      metricName: `text-analysis-${adId}`,
      value: 1, // Indicates analysis complete
      previousValue: 0,
      trend: "up",
      period: new Date().toISOString().split('T')[0], // YYYY-MM-DD format
      category: "text-ad-analysis",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      textAnalysis: analysis as any, // Type assertion for JSON field
    };

    const result = await db.insert(adInsights).values(insight).returning();
    logger.info(`Text analysis insight created with ID: ${result[0].id}`);

    // Update the competitor's last analysis date
    logger.info("About to update competitor last analysis date", { competitorId, userId });
    try {
      await competitorsRepo.updateLastAnalysisDate(competitorId, userId);
      logger.info("Successfully updated competitor last analysis date", { competitorId, userId });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error("Failed to update competitor last analysis date after text analysis", {
        error,
        errorMessage,
        competitorId,
        userId,
      });
    }

    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create text analysis insight", { error, errorMessage, adId, competitorId });
    throw error;
  }
};

/**
 * Get ad IDs that have existing analysis (image or text)
 * Returns a set of ad IDs that have at least one type of analysis stored
 */
export const getAdIdsWithAnalysis = async (
  competitorId: string
): Promise<Set<string>> => {
  try {
    logger.info(`Fetching ad IDs with analysis for competitor: ${competitorId}`);

    const results = await db
      .select()
      .from(adInsights)
      .where(
        and(
          eq(adInsights.competitorId, competitorId),
          // Only get image-ad-analysis and text-ad-analysis categories
          eq(adInsights.category, "image-ad-analysis")
        )
      );

    const textResults = await db
      .select()
      .from(adInsights)
      .where(
        and(
          eq(adInsights.competitorId, competitorId),
          eq(adInsights.category, "text-ad-analysis")
        )
      );

    const adIds = new Set<string>();

    // Extract ad IDs from metric names (format: "image-analysis-{adId}" or "text-analysis-{adId}")
    results.forEach((insight) => {
      const match = insight.metricName.match(/^image-analysis-(.+)$/);
      if (match && match[1]) {
        adIds.add(match[1]);
      }
    });

    textResults.forEach((insight) => {
      const match = insight.metricName.match(/^text-analysis-(.+)$/);
      if (match && match[1]) {
        adIds.add(match[1]);
      }
    });

    logger.info(`Found ${adIds.size} ads with analysis for competitor: ${competitorId}`);
    return adIds;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch ad IDs with analysis`, { error, errorMessage, competitorId });
    throw error;
  }
};
