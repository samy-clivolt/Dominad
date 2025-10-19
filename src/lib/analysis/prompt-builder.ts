/**
 * Dynamic prompt builder for different analysis types
 * Generates specialized prompts for AI-powered ad analysis
 */

import type { Ad, ComponentAnalysisAspect, LandingPageAnalysisResult } from "@/lib/dashboard/types";

/**
 * Build prompt for bulk ad analysis
 * Focuses on patterns, trends, strategy evolution, and thematic consistency
 */
export function buildBulkAnalysisPrompt(ads: Ad[], competitorName: string): string {
  const adSummaries = ads.map((ad, index) => {
    return `
Ad ${index + 1}:
- Title: ${ad.title}
- Description: ${ad.description}
- Platform: ${ad.platform}
- Ad Type: ${ad.adType}
- First Seen: ${ad.firstSeenDate}
- Last Seen: ${ad.lastSeenDate}
- Regions: ${ad.regions?.join(", ") || "N/A"}
- Impressions: ${ad.impressionsLowerBound ?? "N/A"} - ${ad.impressionsUpperBound ?? "N/A"}
- Video URL: ${ad.videoUrl || "N/A"}
- Landing Page: ${ad.clickThroughUrl || "N/A"}
`;
  });

  return `You are analyzing ${ads.length} advertisements from competitor "${competitorName}".

Your task is to identify patterns, themes, and strategic insights across all these ads.

ADVERTISEMENTS DATA:
${adSummaries.join("\n---\n")}

Please provide a comprehensive analysis with the following structure:

1. PATTERNS: Identify recurring patterns in messaging, creative approach, targeting, or timing. For each pattern:
   - Name the pattern
   - Describe what makes it a pattern
   - Count how many ads exhibit this pattern
   - Provide specific examples from the ads

2. THEMES: Identify overarching themes in the marketing strategy:
   - Name each theme
   - Describe the theme's manifestation
   - Count how many ads align with this theme

3. STRATEGY EVOLUTION: Analyze how the advertising strategy has evolved over time:
   - Describe the evolution narrative
   - Create a timeline showing key changes
   - Note any pivots or strategic shifts

4. RECOMMENDATIONS: Based on your analysis, provide actionable recommendations for:
   - What's working well that should be continued
   - What could be improved
   - Opportunities being missed
   - Competitive advantages to leverage

5. KEY INSIGHTS: Provide 3-5 critical insights that summarize the most important findings.

Return your analysis as a structured JSON object matching this schema:
{
  "patterns": [{"name": string, "description": string, "frequency": number, "examples": string[]}],
  "themes": [{"name": string, "description": string, "adsCount": number}],
  "strategyEvolution": {"description": string, "timeline": [{"period": string, "changes": string[]}]},
  "recommendations": string[],
  "keyInsights": string[],
  "metrics": {"totalAdsAnalyzed": number, "dateRange": string, "regionsAnalyzed": string[]}
}`;
}

/**
 * Build prompt for component-specific analysis
 * Deep dive into specific creative elements
 */
export function buildComponentAnalysisPrompt(
  ads: Ad[],
  aspect: ComponentAnalysisAspect,
  competitorName: string
): string {
  const aspectDescriptions: Record<ComponentAnalysisAspect, string> = {
    hook: "the opening hook/attention-grabbing element (first 3-5 seconds of video ads or headline for text ads)",
    cta: "the call-to-action (what action they're asking users to take and how compelling it is)",
    "problem-solution": "the problem-solution framework (how they present pain points and position their solution)",
    "social-proof": "social proof elements (testimonials, reviews, customer counts, trust badges, endorsements)",
    "visual-elements": "visual elements and design (imagery, colors, branding, video production quality)",
    messaging: "core messaging and value proposition (how they communicate benefits, unique selling points, tone)",
  };

  const adData = ads.map((ad, index) => {
    return `
Ad ${index + 1} (ID: ${ad.id}):
- Title: ${ad.title}
- Description: ${ad.description}
- Platform: ${ad.platform}
- Ad Type: ${ad.adType}
- Video URL: ${ad.videoUrl || "N/A"}
- Landing Page: ${ad.clickThroughUrl || "N/A"}
- Impressions: ${ad.impressionsLowerBound ?? "N/A"} - ${ad.impressionsUpperBound ?? "N/A"}
`;
  });

  return `You are analyzing ${ads.length} advertisements from competitor "${competitorName}".

Your task is to perform a deep analysis of ${aspectDescriptions[aspect]} across all these ads.

ADVERTISEMENTS DATA:
${adData.join("\n---\n")}

ANALYSIS FOCUS: ${aspect.toUpperCase()}

Please provide a detailed analysis with the following structure:

1. ASPECT INSIGHTS: Provide detailed insights about how ${competitorName} uses ${aspectDescriptions[aspect]}:
   - Each insight should have: the insight itself, strength level (high/medium/low), and relevance explanation
   - Focus on effectiveness, creativity, and strategic approach
   - Note any unique or innovative techniques

2. BEST EXAMPLES: Identify the top 3-5 examples that demonstrate excellent use of this aspect:
   - Reference the ad ID
   - Include the ad title
   - Extract the specific example of this aspect
   - Explain why it works well

3. WEAKNESSES: Identify areas where this aspect could be improved:
   - Describe each weakness or missed opportunity
   - Explain the potential impact of this weakness
   - Provide a specific suggestion for improvement

4. RECOMMENDATIONS: Provide actionable recommendations for optimizing this aspect:
   - Be specific and tactical
   - Prioritize by impact potential
   - Include both quick wins and strategic improvements

Return your analysis as a structured JSON object matching this schema:
{
  "aspect": "${aspect}",
  "aspectInsights": [{"insight": string, "strength": "high"|"medium"|"low", "relevance": string}],
  "bestExamples": [{"adId": string, "adTitle": string, "example": string, "whyItWorks": string}],
  "weaknesses": [{"issue": string, "impact": string, "suggestion": string}],
  "recommendations": string[],
  "metrics": {"totalAdsAnalyzed": number, "aspectCoverage": string, "averageEffectiveness": string}
}`;
}

/**
 * Build prompt for landing page analysis
 * Combines landing page data with ad creative analysis
 */
export function buildLandingPageAnalysisPrompt(
  landingPageData: LandingPageAnalysisResult,
  relatedAds: Ad[],
  competitorName: string
): string {
  const landingPageSummary = `
VALUE PROPOSITION:
- Headline: ${landingPageData.valueProposition.headline}
- Subheadline: ${landingPageData.valueProposition.subheadline || "N/A"}
- Unique Selling Points: ${landingPageData.valueProposition.uniqueSellingPoints.join(", ")}
- Guarantees: ${landingPageData.valueProposition.guarantees?.join(", ") || "None"}

CALLS TO ACTION:
${landingPageData.callsToAction.map((cta) => `- ${cta.text} (${cta.type})`).join("\n")}

PROMOTIONS:
${landingPageData.promotions?.map((promo) => `- ${promo.title}: ${promo.description} ${promo.discount ? `(${promo.discount})` : ""}`).join("\n") || "None"}

SOCIAL PROOF:
- Customer Count: ${landingPageData.socialProof?.customerCount || "Not mentioned"}
- Testimonials: ${landingPageData.socialProof?.testimonials?.length || 0} testimonials
- Trust Signals: ${landingPageData.socialProof?.trustedByLogos?.length || 0} logos, ${landingPageData.socialProof?.certifications?.length || 0} certifications

PRODUCTS:
${landingPageData.products?.map((product) => `- ${product.name}: ${product.description || "N/A"} (${product.price || "Price not shown"})`).join("\n") || "No specific products listed"}
`;

  const adsData = relatedAds.map((ad, index) => {
    return `
Ad ${index + 1}:
- Title: ${ad.title}
- Description: ${ad.description}
- Platform: ${ad.platform}
- Ad Type: ${ad.adType}
- Landing Page: ${ad.clickThroughUrl}
`;
  });

  return `You are analyzing the landing page and related advertisements for competitor "${competitorName}".

Your task is to evaluate the cohesion between the ad creative and the landing page experience, identify gaps, and provide recommendations for improvement.

LANDING PAGE DATA:
${landingPageSummary}

RELATED ADVERTISEMENTS:
${adsData.join("\n---\n")}

Please provide a comprehensive analysis with the following structure:

1. COHESION SCORE: Provide a score from 0-100 indicating how well the ads and landing page align:
   - 90-100: Exceptional alignment, consistent messaging, seamless experience
   - 70-89: Good alignment with minor inconsistencies
   - 50-69: Moderate alignment with notable gaps
   - 30-49: Poor alignment with significant disconnects
   - 0-29: Very poor alignment, major inconsistencies
   - Include a detailed analysis explaining the score

2. GAP ANALYSIS: Identify specific gaps or disconnects between ads and landing page:
   - Categorize each gap (messaging, visual, value proposition, CTA, etc.)
   - Describe the gap in detail
   - Assess the impact on user experience and conversion
   - Prioritize as high, medium, or low priority

3. RECOMMENDATIONS: Provide actionable recommendations to improve alignment:
   - Be specific and tactical
   - Focus on high-impact improvements
   - Address the most critical gaps first

4. STRENGTHS: Identify what's working well in the ad-to-landing-page experience:
   - Highlight areas of strong alignment
   - Note effective techniques or elements

5. WEAKNESSES: Identify areas that need improvement:
   - Describe each weakness
   - Explain why it's problematic
   - Suggest specific improvements

6. MESSAGE CONSISTENCY: Evaluate how consistently the core message is communicated:
   - Provide a consistency score (0-100)
   - Analyze the consistency
   - List any inconsistencies found

7. CONVERSION OPTIMIZATION: Suggest improvements to optimize for conversions:
   - Provide tactical suggestions
   - Identify priority areas to focus on

Return your analysis as a structured JSON object matching this schema:
{
  "cohesionScore": number,
  "cohesionAnalysis": string,
  "gapAnalysis": [{"category": string, "gap": string, "impact": string, "priority": "high"|"medium"|"low"}],
  "recommendations": string[],
  "strengths": [{"area": string, "description": string}],
  "weaknesses": [{"area": string, "description": string, "improvement": string}],
  "messageConsistency": {"score": number, "analysis": string, "inconsistencies": string[]},
  "conversionOptimization": {"suggestions": string[], "priorityAreas": string[]}
}`;
}
