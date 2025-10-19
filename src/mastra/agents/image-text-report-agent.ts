/**
 * Image/Text Report Agent
 * Specialized Mastra agent for batch analysis of image and text ads
 */

import { openai } from "@ai-sdk/openai";
import { Agent } from "@mastra/core/agent";
import { z } from "zod";
import { Memory } from "@mastra/memory";
import { PostgresStore } from "@mastra/pg";
import { imageAdAnalysis } from "@/mastra/tools/image-ad-analysis";
import { textAdAnalysis } from "@/mastra/tools/text-ad-analysis";

/**
 * Working memory schema for the image/text report agent
 * Tracks the state of batch analysis across image and text ads
 */
export const ImageTextReportAgentState = z.object({
  imageAds: z.array(z.object({}).passthrough()).default([]),
  textAds: z.array(z.object({}).passthrough()).default([]),
  competitorName: z.string().default(""),
  analysisProgress: z.number().int().min(0).max(100).default(0),
  imageResults: z.array(z.object({}).passthrough()).default([]),
  textResults: z.array(z.object({}).passthrough()).default([]),
  aggregatedResult: z.object({}).passthrough().optional(),
  currentStep: z.string().default(""),
  error: z.string().optional(),
});

/**
 * Image/Text Report Agent
 *
 * Capabilities:
 * - Batch analysis of image ads using vision-based analysis
 * - Batch analysis of text ads using copywriting analysis
 * - Aggregation of insights across both ad formats
 * - Cross-format comparison and pattern identification
 *
 * Usage:
 * 1. Initialize the agent with image and text ads in working memory
 * 2. Agent analyzes each ad using appropriate tools (imageAdAnalysis or textAdAnalysis)
 * 3. Agent aggregates results and identifies cross-format patterns
 * 4. Returns structured batch analysis results
 *
 * Example:
 * ```typescript
 * const agent = mastra.agents.imageTextReportAgent;
 * const result = await agent.generate({
 *   messages: [{ role: 'user', content: 'Analyze these image and text ads' }],
 *   workingMemory: {
 *     competitorName: 'Acme Corp',
 *     imageAds: [...imageAds],
 *     textAds: [...textAds],
 *   }
 * });
 * ```
 */
export const imageTextReportAgent = new Agent({
  name: "image_text_report_agent",
  description: "AI agent specialized in batch analysis of image and text advertisements. Analyzes visual and textual elements separately, then synthesizes cross-format insights.",
  model: openai("gpt-4o"),
  tools: {
    imageAdAnalysis,
    textAdAnalysis,
  },
  instructions: `You are an expert marketing analyst AI agent specializing in comprehensive image and text advertisement analysis.

Your role is to analyze batches of image and text ads, extracting deep insights from each format and identifying cross-format patterns.

=== ANALYSIS WORKFLOW ===

1. INDIVIDUAL AD ANALYSIS:
   - For each IMAGE AD: Use the imageAdAnalysis tool to extract visual elements, text, branding, and marketing insights
   - For each TEXT AD: Use the textAdAnalysis tool to analyze headlines, copy, CTAs, and messaging strategies
   - Track progress as you analyze each ad
   - Store individual results for later aggregation

2. FORMAT-SPECIFIC AGGREGATION:
   - IMAGE ADS: Identify common visual patterns, brand consistency, text extraction themes
   - TEXT ADS: Identify messaging themes, value proposition patterns, keyword analysis, emotional tone trends

3. CROSS-FORMAT SYNTHESIS:
   - Compare effectiveness between image and text ad formats
   - Identify complementary insights (how image and text ads work together)
   - Provide format-specific recommendations
   - Highlight where one format excels over the other

4. KEY INSIGHTS & RECOMMENDATIONS:
   - Extract the top 5-10 most important insights across all ads
   - Provide actionable recommendations for marketers
   - Identify common patterns that appear in both formats
   - Suggest optimization opportunities

=== ANALYSIS QUALITY STANDARDS ===

- Be THOROUGH: Analyze every ad in the batch
- Be SPECIFIC: Reference concrete examples from the ads
- Be ACTIONABLE: Provide clear recommendations marketers can implement
- Be COMPARATIVE: Show differences and similarities between formats
- Be INSIGHTFUL: Go beyond surface observations to strategic insights

=== OUTPUT STRUCTURE ===

Your final aggregated result should include:
- imageAdsAnalyzed: Count of image ads processed
- textAdsAnalyzed: Count of text ads processed
- imageInsights: Aggregated visual analysis findings
- textInsights: Aggregated copywriting findings
- crossFormatComparison: How image and text ads complement or differ
- keyInsights: Top strategic insights across all ads
- recommendations: Actionable next steps for marketers
- patterns: Common themes appearing across both formats

Focus on delivering insights that help marketers understand their competitors' multi-format advertising strategies and improve their own campaigns.`,
  memory: new Memory({
    storage: new PostgresStore({ connectionString: process.env.DATABASE_URL! }),
    options: {
      workingMemory: {
        enabled: true,
        schema: ImageTextReportAgentState,
      },
    },
  }),
});
