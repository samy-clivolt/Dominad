import { db } from "@/lib/db/client";
import { reportAds, type NewReportAd } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { logger } from "@/lib/logger";

/**
 * Repository for managing report-ad associations
 * Handles the many-to-many relationship between reports and ads
 */
export const reportAdsRepository = {
  /**
   * Link multiple ads to a report
   * Creates junction records between a report and multiple ads
   * @param reportId - ID of the report
   * @param adIds - Array of ad IDs to link
   */
  async linkAdsToReport(reportId: string, adIds: string[]): Promise<void> {
    try {
      if (adIds.length === 0) {
        logger.warn("linkAdsToReport called with empty adIds array", {
          reportId,
        });
        return;
      }

      const newReportAds: NewReportAd[] = adIds.map((adId) => ({
        id: nanoid(),
        reportId,
        adId,
      }));

      await db.insert(reportAds).values(newReportAds);

      logger.info("Linked ads to report", {
        reportId,
        adCount: adIds.length,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logger.error("Failed to link ads to report", {
        reportId,
        adIds,
        error,
        errorMessage,
      });
      throw error;
    }
  },

  /**
   * Get all ad IDs associated with a report
   * @param reportId - ID of the report
   * @returns Array of ad IDs
   */
  async getAdsByReportId(reportId: string): Promise<string[]> {
    try {
      const results = await db
        .select({ adId: reportAds.adId })
        .from(reportAds)
        .where(eq(reportAds.reportId, reportId));

      return results.map((r) => r.adId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logger.error("Failed to get ads by report ID", {
        reportId,
        error,
        errorMessage,
      });
      throw error;
    }
  },

  /**
   * Get all report IDs associated with an ad
   * @param adId - ID of the ad
   * @returns Array of report IDs
   */
  async getReportsByAdId(adId: string): Promise<string[]> {
    try {
      const results = await db
        .select({ reportId: reportAds.reportId })
        .from(reportAds)
        .where(eq(reportAds.adId, adId));

      return results.map((r) => r.reportId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logger.error("Failed to get reports by ad ID", {
        adId,
        error,
        errorMessage,
      });
      throw error;
    }
  },

  /**
   * Unlink a specific ad from a report
   * @param reportId - ID of the report
   * @param adId - ID of the ad to unlink
   */
  async unlinkAdFromReport(reportId: string, adId: string): Promise<void> {
    try {
      await db
        .delete(reportAds)
        .where(
          and(eq(reportAds.reportId, reportId), eq(reportAds.adId, adId))
        );

      logger.info("Unlinked ad from report", {
        reportId,
        adId,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logger.error("Failed to unlink ad from report", {
        reportId,
        adId,
        error,
        errorMessage,
      });
      throw error;
    }
  },

  /**
   * Unlink all ads from a report
   * @param reportId - ID of the report
   */
  async unlinkAllAdsFromReport(reportId: string): Promise<void> {
    try {
      await db.delete(reportAds).where(eq(reportAds.reportId, reportId));

      logger.info("Unlinked all ads from report", {
        reportId,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logger.error("Failed to unlink all ads from report", {
        reportId,
        error,
        errorMessage,
      });
      throw error;
    }
  },
};
