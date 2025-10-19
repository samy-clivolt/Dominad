/**
 * Background Analysis Processor
 * Executes analysis tasks asynchronously in the background
 */

import { logger } from "@/lib/logger";
import * as analysisTasksRepository from "@/lib/db/repositories/analysis-tasks";
import * as reportsRepository from "@/lib/db/repositories/reports";
import * as adsRepository from "@/lib/db/repositories/ads";
import * as adInsightsRepository from "@/lib/db/repositories/ad-insights";
import { applyAdFilters, getFilterSummary } from "@/lib/analysis/ad-filter";
import {
  executeBulkAnalysis,
  executeComponentAnalysis,
  executeLandingPageAnalysis,
  executeImageTextBatchAnalysis,
} from "@/lib/analysis/analysis-service";
import type {
  BulkAnalysisResult,
  ComponentAnalysisResult,
  LandingPageReportResult,
  ImageTextBatchAnalysisResult,
} from "@/lib/analysis/types";
import type { ComponentAnalysisAspect } from "@/lib/dashboard/types";

interface AnalysisRequestParams {
  taskId: string;
  userId: string;
  competitorId: string;
  competitorName: string;
  analysisType: "bulk-ads" | "component-specific" | "landing-page-full" | "image-text-batch";
  filters?: {
    regions?: string[];
    impressionsMin?: number;
    impressionsMax?: number;
    dateRangeStart?: string;
    dateRangeEnd?: string;
    activityLengthDays?: number;
  };
  aspects?: ComponentAnalysisAspect[];
  adIds?: string[];
  landingPageUrl?: string;
}

/**
 * Execute analysis in the background asynchronously
 * This function runs the analysis without blocking the API response
 */
export async function executeAnalysisInBackground(
  params: AnalysisRequestParams
): Promise<void> {
  const {
    taskId,
    userId,
    competitorId,
    competitorName,
    analysisType,
    filters,
    aspects,
    adIds,
    landingPageUrl,
  } = params;

  try {
    logger.info(
      `[Background Processor] Starting analysis for task ${taskId}`,
      {
        taskId,
        competitorId,
        analysisType,
      }
    );

    // Update task status to running
    await analysisTasksRepository.update(taskId, userId, {
      status: "running",
      progress: 10,
    });

    // Fetch ads for the competitor
    let ads = await adsRepository.getByCompetitorId(competitorId);
    logger.info(
      `[Background Processor] Fetched ${ads.length} ads for competitor ${competitorId}`
    );

    // Update progress
    await analysisTasksRepository.updateProgress(taskId, userId, 25);

    // Apply filters if provided
    if (filters) {
      ads = applyAdFilters(ads, filters);
      logger.info(
        `[Background Processor] After filtering: ${ads.length} ads remaining`
      );
    }

    // Filter by specific ad IDs if provided
    if (adIds && adIds.length > 0) {
      ads = ads.filter((ad) => adIds.includes(ad.id));
      logger.info(
        `[Background Processor] After ad ID filtering: ${ads.length} ads remaining`
      );
    }

    // Check if we have ads to analyze
    if (ads.length === 0) {
      const errorMessage = "No ads match the selected filters";
      logger.warn(`[Background Processor] ${errorMessage}`);
      await analysisTasksRepository.fail(taskId, userId, errorMessage);
      return;
    }

    // Update progress
    await analysisTasksRepository.updateProgress(taskId, userId, 50);

    // Prepare report variables
    let reportName = "";
    let reportType = "";
    let analysisResult:
      | BulkAnalysisResult
      | ComponentAnalysisResult
      | LandingPageReportResult
      | ImageTextBatchAnalysisResult
      | null = null;
    let insights: string[] = [];

    // Execute appropriate analysis based on type
    if (analysisType === "bulk-ads") {
      reportType = "Bulk Analysis";
      reportName = `Bulk Analysis - ${competitorName} (${ads.length} ads)`;

      logger.info("[Background Processor] Executing bulk ad analysis");

      analysisResult = await executeBulkAnalysis(ads, competitorName);
      insights = analysisResult.keyInsights || [];
    } else if (analysisType === "component-specific") {
      if (!aspects || aspects.length === 0) {
        throw new Error("Component analysis requires at least one aspect");
      }

      const aspect = aspects[0]; // Use first aspect for now
      reportType = "Component Analysis";
      reportName = `${aspect.toUpperCase()} Analysis - ${competitorName}`;

      logger.info(
        `[Background Processor] Executing component analysis for aspect: ${aspect}`
      );

      analysisResult = await executeComponentAnalysis(
        ads,
        aspect,
        competitorName
      );
      insights = analysisResult.recommendations || [];
    } else if (analysisType === "landing-page-full") {
      if (!landingPageUrl) {
        throw new Error("Landing page analysis requires a landing page URL");
      }

      reportType = "Landing Page Analysis";
      reportName = `Landing Page Analysis - ${competitorName}`;

      logger.info(
        `[Background Processor] Executing landing page analysis for URL: ${landingPageUrl}`
      );

      // Fetch landing page analysis from ad insights
      const adsWithLandingPage = ads.filter(
        (ad) => ad.clickThroughUrl === landingPageUrl
      );
      if (adsWithLandingPage.length === 0) {
        throw new Error("No ads found with this landing page URL");
      }

      const adWithLandingPage = adsWithLandingPage[0];
      const landingPageInsights =
        await adInsightsRepository.getLandingPageAnalysisByAdId(
          adWithLandingPage.id,
          competitorId
        );

      if (
        !landingPageInsights ||
        !landingPageInsights.landingPageAnalysis
      ) {
        throw new Error(
          "Landing page analysis not found. Please analyze the landing page first."
        );
      }

      // Type assertion for JSON field from database
      const landingPageData = landingPageInsights.landingPageAnalysis as unknown as import("@/lib/dashboard/types").LandingPageAnalysisResult;

      analysisResult = await executeLandingPageAnalysis(
        landingPageData,
        adsWithLandingPage,
        competitorName
      );
      insights = analysisResult.recommendations || [];
    } else if (analysisType === "image-text-batch") {
      reportType = "Image & Text Analysis";
      reportName = `Image & Text Analysis - ${competitorName} (${ads.length} ads)`;

      logger.info("[Background Processor] Executing image/text batch analysis");

      analysisResult = await executeImageTextBatchAnalysis(ads, competitorName);
      insights = analysisResult.keyInsights || [];

      // Store individual ad insights in adInsights table
      const imageAds = ads.filter(ad => ad.adType === 'image');
      const textAds = ads.filter(ad => ad.adType === 'text');

      // Note: Individual insights from the agent's tool calls would ideally be stored here
      // For now, we store the aggregated insights
      logger.info(
        `[Background Processor] Analyzed ${imageAds.length} image ads and ${textAds.length} text ads`
      );
    } else {
      throw new Error(`Unsupported analysis type: ${analysisType}`);
    }

    // Update progress
    await analysisTasksRepository.updateProgress(taskId, userId, 75);

    // Create report in database with ad associations
    const analyzedAdIds = ads.map((ad) => ad.id);
    const report = await reportsRepository.create(
      {
        userId,
        competitorId,
        competitorName,
        type: reportType,
        name: reportName,
        date: new Date().toISOString(),
        status: "Published",
        analysisType,
        filters: filters || null,
        results: analysisResult,
        insights,
        metadata: {
          adsAnalyzed: ads.length,
          filterSummary: filters
            ? getFilterSummary(filters)
            : "No filters applied",
          generatedAt: new Date().toISOString(),
        },
      },
      analyzedAdIds
    );

    logger.info(
      `[Background Processor] Analysis report created successfully with ID: ${report.id}`
    );

    // Mark task as completed
    await analysisTasksRepository.complete(
      taskId,
      userId,
      JSON.stringify({ reportId: report.id })
    );

    logger.info(
      `[Background Processor] Task ${taskId} completed successfully`,
      {
        taskId,
        reportId: report.id,
      }
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    logger.error(`[Background Processor] Task ${taskId} failed`, {
      error,
      errorMessage,
      taskId,
    });

    // Mark task as failed
    await analysisTasksRepository.fail(taskId, userId, errorMessage);
  }
}

/**
 * Start analysis execution in the background without blocking
 * Uses Promise.resolve().then() to ensure non-blocking execution
 */
export function startBackgroundAnalysis(
  params: AnalysisRequestParams
): void {
  // Execute in the next tick to avoid blocking the current request
  Promise.resolve().then(() => {
    executeAnalysisInBackground(params).catch((error) => {
      logger.error(
        "[Background Processor] Unhandled error in background analysis",
        {
          error,
          errorMessage: error instanceof Error ? error.message : "Unknown error",
          taskId: params.taskId,
        }
      );
    });
  });

  logger.info(
    `[Background Processor] Analysis task ${params.taskId} queued for background execution`
  );
}
