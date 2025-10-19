/**
 * Analysis Service
 * High-level functions for executing different types of ad analysis using Mastra agent
 */

import { mastra } from '@/mastra';
import type { Ad, ComponentAnalysisAspect, LandingPageAnalysisResult } from '@/lib/dashboard/types';
import {
  BulkAnalysisResultSchema,
  ComponentAnalysisResultSchema,
  LandingPageReportResultSchema,
  ImageTextBatchAnalysisResultSchema,
  type BulkAnalysisResult,
  type ComponentAnalysisResult,
  type LandingPageReportResult,
  type ImageTextBatchAnalysisResult,
} from './types';
import {
  buildBulkAnalysisPrompt,
  buildComponentAnalysisPrompt,
  buildLandingPageAnalysisPrompt,
} from './prompt-builder';
import { logger } from '@/lib/logger';

/**
 * Execute bulk ad analysis across multiple ads
 * Identifies patterns, themes, and strategic insights
 */
export async function executeBulkAnalysis(
  ads: Ad[],
  competitorName: string
): Promise<BulkAnalysisResult> {
  try {
    logger.info('[executeBulkAnalysis] Starting bulk analysis', {
      adsCount: ads.length,
      competitorName,
    });

    // Get the analysis agent
    const agent = mastra.getAgent('analysis_agent');

    // Build the prompt
    const prompt = buildBulkAnalysisPrompt(ads, competitorName);

    // Call agent with structured output
    const response = await agent.generate(prompt, {
      structuredOutput: {
        schema: BulkAnalysisResultSchema,
      },
      maxSteps: 1,
    });

    // Extract the structured result
    const result = response.object as BulkAnalysisResult;

    logger.info('[executeBulkAnalysis] Bulk analysis completed successfully', {
      patternsFound: result.patterns?.length || 0,
      themesFound: result.themes?.length || 0,
      recommendationsCount: result.recommendations?.length || 0,
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('[executeBulkAnalysis] Error executing bulk analysis', {
      error,
      errorMessage,
    });
    throw new Error(`Failed to execute bulk analysis: ${errorMessage}`);
  }
}

/**
 * Execute component-specific analysis
 * Deep dive into a specific creative aspect (hook, CTA, messaging, etc.)
 */
export async function executeComponentAnalysis(
  ads: Ad[],
  aspect: ComponentAnalysisAspect,
  competitorName: string
): Promise<ComponentAnalysisResult> {
  try {
    logger.info('[executeComponentAnalysis] Starting component analysis', {
      adsCount: ads.length,
      aspect,
      competitorName,
    });

    // Get the analysis agent
    const agent = mastra.getAgent('analysis_agent');

    // Build the prompt
    const prompt = buildComponentAnalysisPrompt(ads, aspect, competitorName);

    // Call agent with structured output
    const response = await agent.generate(prompt, {
      structuredOutput: {
        schema: ComponentAnalysisResultSchema,
      },
      maxSteps: 1,
    });

    // Extract the structured result
    const result = response.object as ComponentAnalysisResult;

    logger.info('[executeComponentAnalysis] Component analysis completed successfully', {
      aspect: result.aspect,
      insightsCount: result.aspectInsights?.length || 0,
      examplesCount: result.bestExamples?.length || 0,
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('[executeComponentAnalysis] Error executing component analysis', {
      error,
      errorMessage,
    });
    throw new Error(`Failed to execute component analysis: ${errorMessage}`);
  }
}

/**
 * Execute landing page analysis
 * Evaluates cohesion between ads and landing page, identifies gaps
 */
export async function executeLandingPageAnalysis(
  landingPageData: LandingPageAnalysisResult,
  relatedAds: Ad[],
  competitorName: string
): Promise<LandingPageReportResult> {
  try {
    logger.info('[executeLandingPageAnalysis] Starting landing page analysis', {
      adsCount: relatedAds.length,
      competitorName,
    });

    // Get the analysis agent
    const agent = mastra.getAgent('analysis_agent');

    // Build the prompt
    const prompt = buildLandingPageAnalysisPrompt(landingPageData, relatedAds, competitorName);

    // Call agent with structured output
    const response = await agent.generate(prompt, {
      structuredOutput: {
        schema: LandingPageReportResultSchema,
      },
      maxSteps: 1,
    });

    // Extract the structured result
    const result = response.object as LandingPageReportResult;

    logger.info('[executeLandingPageAnalysis] Landing page analysis completed successfully', {
      cohesionScore: result.cohesionScore,
      gapsFound: result.gapAnalysis?.length || 0,
      recommendationsCount: result.recommendations?.length || 0,
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('[executeLandingPageAnalysis] Error executing landing page analysis', {
      error,
      errorMessage,
    });
    throw new Error(`Failed to execute landing page analysis: ${errorMessage}`);
  }
}

/**
 * Execute image and text batch analysis
 * Analyzes multiple image and text ads together, identifying cross-format patterns
 */
export async function executeImageTextBatchAnalysis(
  ads: Ad[],
  competitorName: string
): Promise<ImageTextBatchAnalysisResult> {
  try {
    // Filter ads by type
    const imageAds = ads.filter(ad => ad.adType === 'image');
    const textAds = ads.filter(ad => ad.adType === 'text');

    logger.info('[executeImageTextBatchAnalysis] Starting image/text batch analysis', {
      totalAds: ads.length,
      imageAdsCount: imageAds.length,
      textAdsCount: textAds.length,
      competitorName,
    });

    if (imageAds.length === 0 && textAds.length === 0) {
      throw new Error('No image or text ads provided for analysis');
    }

    // Get the image/text report agent
    const agent = mastra.getAgent('image_text_report_agent');

    // Build comprehensive prompt
    const prompt = buildImageTextBatchAnalysisPrompt(imageAds, textAds, competitorName);

    // Call agent with structured output
    // Use maxSteps > 1 to allow the agent to call tools for each ad
    const response = await agent.generate(prompt, {
      structuredOutput: {
        schema: ImageTextBatchAnalysisResultSchema,
      },
      maxSteps: Math.max(5, imageAds.length + textAds.length + 2), // Enough steps for all ads + aggregation
    });

    // Extract the structured result
    const result = response.object as ImageTextBatchAnalysisResult;

    logger.info('[executeImageTextBatchAnalysis] Image/text batch analysis completed successfully', {
      imageAdsAnalyzed: result.imageAdsAnalyzed,
      textAdsAnalyzed: result.textAdsAnalyzed,
      keyInsightsCount: result.keyInsights?.length || 0,
      recommendationsCount: result.recommendations?.length || 0,
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('[executeImageTextBatchAnalysis] Error executing image/text batch analysis', {
      error,
      errorMessage,
    });
    throw new Error(`Failed to execute image/text batch analysis: ${errorMessage}`);
  }
}

/**
 * Build prompt for image/text batch analysis
 */
function buildImageTextBatchAnalysisPrompt(
  imageAds: Ad[],
  textAds: Ad[],
  competitorName: string
): string {
  const imageAdsList = imageAds.map((ad, idx) =>
    `Image Ad ${idx + 1}:
- ID: ${ad.id}
- Title: ${ad.title || 'N/A'}
- Image URL: ${ad.imageUrl || 'N/A'}
- Landing Page: ${ad.clickThroughUrl || 'N/A'}
- First Seen: ${ad.firstSeenDate ? new Date(ad.firstSeenDate).toLocaleDateString() : 'N/A'}
- Last Seen: ${ad.lastSeenDate ? new Date(ad.lastSeenDate).toLocaleDateString() : 'N/A'}`
  ).join('\n\n');

  const textAdsList = textAds.map((ad, idx) =>
    `Text Ad ${idx + 1}:
- ID: ${ad.id}
- Title: ${ad.title || 'N/A'}
- Description: ${ad.description || 'N/A'}
- Landing Page: ${ad.clickThroughUrl || 'N/A'}
- First Seen: ${ad.firstSeenDate ? new Date(ad.firstSeenDate).toLocaleDateString() : 'N/A'}
- Last Seen: ${ad.lastSeenDate ? new Date(ad.lastSeenDate).toLocaleDateString() : 'N/A'}`
  ).join('\n\n');

  return `Analyze this batch of image and text advertisements from ${competitorName}.

=== IMAGE ADS (${imageAds.length} total) ===
${imageAdsList || 'No image ads to analyze'}

=== TEXT ADS (${textAds.length} total) ===
${textAdsList || 'No text ads to analyze'}

=== ANALYSIS INSTRUCTIONS ===

1. ANALYZE EACH AD INDIVIDUALLY:
   - Use the imageAdAnalysis tool for each image ad to extract visual elements, text, and marketing insights
   - Use the textAdAnalysis tool for each text ad to analyze copy, CTAs, and messaging
   - Track your progress as you analyze each ad

2. AGGREGATE FORMAT-SPECIFIC INSIGHTS:
   - For IMAGE ADS: Summarize text extraction findings, assess brand consistency across visuals, identify common visual patterns
   - For TEXT ADS: Identify messaging themes, extract value proposition patterns, analyze keywords and emotional tone

3. CROSS-FORMAT COMPARISON:
   - Compare the effectiveness between image and text ad formats
   - Identify complementary insights (how they work together)
   - Provide format-specific recommendations
   - Highlight where one format excels over the other

4. SYNTHESIZE KEY INSIGHTS:
   - Extract the top 5-10 most important insights across ALL ads
   - Identify common patterns that appear in both formats
   - Provide actionable recommendations for marketers
   - Suggest optimization opportunities

Return a comprehensive analysis following the ImageTextBatchAnalysisResult schema with all required fields populated.

Focus on delivering strategic insights that help marketers understand ${competitorName}'s multi-format advertising strategy.`;
}
