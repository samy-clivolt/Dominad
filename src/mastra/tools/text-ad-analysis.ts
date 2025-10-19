import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { openai } from '@ai-sdk/openai';
import { generateObject } from 'ai';

// Define the analysis schema matching TextAdAnalysisResult
const textAdAnalysisSchema = z.object({
  headline_analysis: z.string().min(50).describe('Analysis of headline effectiveness, including attention-grabbing power and clarity'),
  description_analysis: z.string().min(50).describe('Analysis of description/body copy effectiveness and persuasion techniques'),
  value_propositions: z.array(z.string()).describe('Key value propositions and benefits identified in the ad copy'),
  pain_points: z.array(z.string()).describe('Pain points and problems addressed by the ad'),
  call_to_action: z.string().describe('CTA analysis including effectiveness, clarity, and urgency'),
  target_audience: z.string().min(30).describe('Target audience based on language, tone, and messaging approach'),
  emotional_tone: z.string().min(20).describe('Emotional appeal and tone of the copy (e.g., urgent, professional, friendly, authoritative)'),
  competitive_advantages: z.array(z.string()).describe('Unique selling points and differentiation vs competitors'),
  marketing_insights: z.string().min(50).describe('Overall marketing strategy insights and effectiveness analysis'),
  keywords_used: z.array(z.string()).describe('Key marketing and SEO keywords identified in the copy'),
});

// Helper function to extract all text from ad variations
interface AdVariation {
  headline?: string;
  description?: string;
  body?: string;
  cta?: string;
}

function extractAdContent(variations: AdVariation[]): {
  headlines: string[];
  descriptions: string[];
  ctas: string[];
  allText: string;
} {
  const headlines: string[] = [];
  const descriptions: string[] = [];
  const ctas: string[] = [];

  variations.forEach(variation => {
    if (variation.headline) {
      headlines.push(variation.headline);
    }
    if (variation.description) {
      descriptions.push(variation.description);
    }
    if (variation.body) {
      descriptions.push(variation.body);
    }
    if (variation.cta) {
      ctas.push(variation.cta);
    }
  });

  // Remove duplicates
  const uniqueHeadlines = [...new Set(headlines)];
  const uniqueDescriptions = [...new Set(descriptions)];
  const uniqueCtas = [...new Set(ctas)];

  // Combine all text for analysis
  const allText = [
    ...uniqueHeadlines.map(h => `Headline: ${h}`),
    ...uniqueDescriptions.map(d => `Description: ${d}`),
    ...uniqueCtas.map(c => `CTA: ${c}`),
  ].join('\n\n');

  return {
    headlines: uniqueHeadlines,
    descriptions: uniqueDescriptions,
    ctas: uniqueCtas,
    allText,
  };
}

export const textAdAnalysis = createTool({
  id: 'text-ad-analysis',
  description: 'Analyze text advertisements using AI to extract insights from copy and messaging',
  inputSchema: z.object({
    title: z.string().describe('Main title/headline of the ad'),
    description: z.string().optional().describe('Main description of the ad'),
    variations: z.array(z.object({
      headline: z.string().optional(),
      description: z.string().optional(),
      body: z.string().optional(),
      cta: z.string().optional(),
    })).optional().describe('All variations of the ad copy'),
    competitorName: z.string().optional().describe('Name of the competitor for context'),
    landingPageUrl: z.string().optional().describe('Landing page URL for additional context'),
    additionalContext: z.string().optional().describe('Additional context about the ad or campaign'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    analysis: textAdAnalysisSchema.optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { title, description, variations, competitorName, landingPageUrl, additionalContext } = context;

    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OPENAI_API_KEY not configured',
      };
    }

    try {
      // Extract all content from variations if provided
      let contentToAnalyze = '';
      if (variations && variations.length > 0) {
        const extracted = extractAdContent(variations);
        contentToAnalyze = extracted.allText;
      } else {
        // Fallback to title and description if no variations
        contentToAnalyze = `Headline: ${title}\n\nDescription: ${description || 'Not provided'}`;
      }

      const prompt = `You are an expert in copywriting and marketing analysis. Analyze this text advertisement in comprehensive detail.

${competitorName ? `This ad is from ${competitorName}.` : ''}
${landingPageUrl ? `Landing page: ${landingPageUrl}` : ''}
${additionalContext ? `Additional context: ${additionalContext}` : ''}

=== AD COPY TO ANALYZE ===
${contentToAnalyze}
===========================

CRITICAL INSTRUCTIONS:
1. Analyze ALL variations of headlines and descriptions
2. Identify ALL value propositions and benefits
3. Extract ALL pain points being addressed
4. Analyze the effectiveness of copywriting techniques
5. Provide ACTIONABLE insights for marketers
6. Be THOROUGH and SPECIFIC in your analysis

=== HEADLINE ANALYSIS ===
Analyze the headline(s) effectiveness:
- Attention-grabbing power (1-10 scale with justification)
- Clarity and comprehension
- Emotional triggers used
- Power words and action verbs
- Length and readability
- Match with target audience expectations
- A/B testing insights from variations

=== DESCRIPTION ANALYSIS ===
Analyze the body copy/descriptions:
- Persuasion techniques used (e.g., social proof, scarcity, authority)
- Story structure and flow
- Features vs. benefits balance
- Specificity and credibility
- Reading level and accessibility
- Key messages and themes
- Supporting evidence and claims

=== VALUE PROPOSITIONS ===
Identify all value propositions:
- Primary value proposition
- Secondary benefits
- Unique selling points
- Tangible vs. intangible benefits
- Time/money/effort savings claimed
- Transformation promised

=== PAIN POINTS ===
Extract all pain points addressed:
- Primary problem being solved
- Secondary frustrations addressed
- Emotional pain points
- Practical/functional pain points
- Hidden pain points implied
- Problem agitation techniques

=== CALL TO ACTION ===
Analyze the CTA effectiveness:
- Action verb strength
- Clarity of next step
- Urgency level (1-10 scale)
- Friction reduction
- Value reinforcement
- Multiple CTAs coordination

=== TARGET AUDIENCE ===
Infer the target audience:
- Demographics implied by language
- Sophistication level
- Industry or niche
- B2B vs. B2C indicators
- Job titles or roles targeted
- Pain points that resonate with specific groups

=== EMOTIONAL TONE ===
Analyze the emotional appeal:
- Primary emotion targeted
- Tone of voice (formal/casual/urgent/friendly)
- Trust-building elements
- Fear vs. aspiration balance
- Empathy and understanding shown

=== COMPETITIVE ADVANTAGES ===
Identify differentiation strategies:
- Unique claims made
- Positioning vs. competitors
- Category disruption attempts
- Price/value positioning
- Innovation highlights
- Market leadership claims

=== MARKETING INSIGHTS ===
Overall marketing strategy analysis:
- Funnel stage targeting (awareness/consideration/decision)
- Marketing framework used (AIDA, PAS, etc.)
- Conversion optimization techniques
- Testing opportunities identified
- Strengths and weaknesses
- Improvement recommendations

=== KEYWORDS ===
Extract marketing and SEO keywords:
- Primary keywords
- Long-tail keywords
- Emotional trigger words
- Industry-specific terms
- Brand-related keywords
- Action-oriented keywords

Provide a comprehensive analysis that marketers can use to understand the effectiveness of this text ad and apply learnings to their own campaigns.`;

      // Use GPT-4 to analyze the text ad
      const result = await generateObject({
        model: openai('gpt-4.1'),
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        schema: textAdAnalysisSchema,
      });

      return {
        success: true,
        analysis: result.object,
      };
    } catch (error) {
      console.error('Error analyzing text ad:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze text ad',
      };
    }
  },
});