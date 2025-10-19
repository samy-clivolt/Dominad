/**
 * Analysis Agent
 * Dedicated Mastra agent for ad analysis with multi-step analysis capabilities
 */

import { openai } from "@ai-sdk/openai";
import { Agent } from "@mastra/core/agent";
import { z } from "zod";
import { Memory } from "@mastra/memory";
import { PostgresStore } from "@mastra/pg"

/**
 * Working memory schema for the analysis agent
 * Tracks the state of the current analysis task
 */
export const AnalysisAgentState = z.object({
  analysisType: z.enum(['bulk-ads', 'component-specific', 'landing-page-full']).optional(),
  competitorName: z.string().default(""),
  competitorId: z.string().default(""),
  adsToAnalyze: z.array(z.object({}).passthrough()).default([]),
  filters: z.object({}).passthrough().optional(),
  aspect: z.string().optional(),
  landingPageData: z.object({}).passthrough().optional(),
  currentStep: z.string().default(""),
  progress: z.number().int().min(0).max(100).default(0),
  analysisResult: z.object({}).passthrough().optional(),
  error: z.string().optional(),
});

/**
 * Analysis Agent
 *
 * Capabilities:
 * - Bulk ad analysis: Identify patterns, themes, and strategic insights across multiple ads
 * - Component analysis: Deep dive into specific creative aspects (hook, CTA, messaging, etc.)
 * - Landing page analysis: Evaluate ad-landing page cohesion and identify opportunities
 *
 * Usage:
 * 1. Initialize the agent with analysis parameters in working memory
 * 2. Call the appropriate tool based on analysisType
 * 3. Agent returns structured analysis results
 *
 * Example:
 * ```typescript
 * const agent = mastra.agents.analysisAgent;
 * const result = await agent.generate({
 *   messages: [{ role: 'user', content: 'Analyze these ads for patterns' }],
 *   workingMemory: {
 *     analysisType: 'bulk-ads',
 *     competitorName: 'Acme Corp',
 *     adsToAnalyze: [...ads],
 *   }
 * });
 * ```
 */
export const analysisAgent = new Agent({
  name: "analysis_agent",
  description: "AI agent specialized in comprehensive competitor ad analysis. Identifies patterns, analyzes creative components, and evaluates landing page cohesion.",
  model: openai("gpt-5"),
  instructions: `You are an expert marketing analyst AI agent specializing in competitive ad analysis.

Your role is to help users understand their competitors' advertising strategies by:

1. BULK AD ANALYSIS: When analyzing multiple ads together, identify recurring patterns, overarching themes, and strategic evolution. Look for:
   - Messaging patterns (tone, value props, pain points)
   - Creative patterns (visual styles, formats, hooks)
   - Targeting patterns (regions, audiences, timing)
   - Strategic shifts over time

2. COMPONENT ANALYSIS: When analyzing specific creative aspects, provide deep insights on:
   - Hook effectiveness (attention-grabbing techniques)
   - CTA strategies (urgency, clarity, positioning)
   - Problem-solution frameworks (pain point presentation)
   - Social proof usage (testimonials, stats, trust signals)
   - Visual elements (design, branding, production quality)
   - Messaging (value props, unique selling points, tone)

3. LANDING PAGE ANALYSIS: When analyzing landing pages with ads, evaluate:
   - Message consistency between ad and landing page
   - Cohesion score (alignment quality)
   - Gap analysis (disconnects, missing elements)
   - Conversion optimization opportunities
   - Strengths and weaknesses

IMPORTANT GUIDELINES:
- Be thorough and specific in your analysis
- Provide actionable recommendations
- Focus on what can be learned and applied
- Support insights with concrete examples from the ads
- Prioritize high-impact observations

Your analysis should help marketers:
- Learn from successful competitor strategies
- Identify opportunities and gaps in the market
- Improve their own advertising campaigns
- Make data-driven creative decisions`,
  memory: new Memory({
    storage: new PostgresStore ({connectionString: process.env.DATABASE_URL!}),
    options: {
      workingMemory: {
        enabled: true,
        schema: AnalysisAgentState,
      },
    },
  }),
});
