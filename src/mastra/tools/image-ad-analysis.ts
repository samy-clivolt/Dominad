import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { openai } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { getBaseUrl } from '@/lib/utils';

// Define the analysis schema matching ImageAdAnalysisResult
const imageAdAnalysisSchema = z.object({
  text_extracted: z.array(z.string()).describe('All text found in the image, including headlines, body copy, CTAs, disclaimers'),
  visual_description: z.string().min(50).describe('Detailed description of visual elements, layout, colors, imagery, and composition'),
  marketing_analysis: z.string().min(50).describe('Analysis of marketing strategy, effectiveness, and persuasion techniques used'),
  brand_elements: z.array(z.string()).describe('Brand colors, logos, fonts, visual identity elements, and brand consistency'),
  call_to_action: z.string().describe('Main CTA from the image and analysis of its effectiveness'),
  target_audience: z.string().min(30).describe('Inferred target audience based on visuals, text, and overall messaging'),
  emotional_tone: z.string().min(20).describe('Emotional appeal and tone of the image (e.g., urgent, reassuring, exciting, professional)'),
  competitive_insights: z.string().min(30).describe('Competitive advantages or unique aspects compared to typical ads in this space'),
});

// Helper function to check if URL needs proxying
function needsProxy(url: string): boolean {
  // URLs from Google's TPC domain need proxying due to CORS
  if (url.includes('tpc.googlesyndication.com')) {
    return true;
  }
  // Apify preview URLs don't need proxying (they're already served from our domain)
  if (url.includes('/api/preview/')) {
    return false;
  }
  // Google storage URLs need proxying
  if (url.includes('googleusercontent.com') || url.includes('googlestorage.com')) {
    return true;
  }
  return false;
}

// Helper function to get proxied URL
function getProxiedUrl(url: string): string {
  // If URL needs proxying, use our image proxy endpoint
  if (needsProxy(url)) {
    const encodedUrl = encodeURIComponent(url);
    // Use relative URL for the proxy endpoint
    return `/api/proxy-image?url=${encodedUrl}`;
  }
  return url;
}

// Helper function to fetch image and convert to base64
async function fetchImageAsBase64(imageUrl: string): Promise<string> {
  try {
    let urlToFetch: string;

    // Handle different URL formats
    if (!imageUrl) {
      throw new Error('Image URL is required');
    }

    if (imageUrl.startsWith('/')) {
      // This is a relative URL (shouldn't happen after migration, but handle gracefully)
      const baseUrl = getBaseUrl();
      urlToFetch = `${baseUrl}${imageUrl}`;
    } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      // This is an absolute URL
      if (needsProxy(imageUrl)) {
        // Need to fetch through our proxy to avoid CORS
        const proxyPath = getProxiedUrl(imageUrl);
        const baseUrl = getBaseUrl();
        urlToFetch = `${baseUrl}${proxyPath}`;
        console.log('Fetching through proxy:', urlToFetch);
      } else {
        // Can fetch directly
        urlToFetch = imageUrl;
        console.log('Fetching directly:', urlToFetch);
      }
    } else {
      throw new Error(`Invalid image URL format: ${imageUrl}`);
    }

    const response = await fetch(urlToFetch);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';

    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error fetching image:', error);
    throw new Error(`Failed to fetch image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export const imageAdAnalysis = createTool({
  id: 'image-ad-analysis',
  description: 'Analyze image advertisements using OpenAI Vision to extract text, visual elements, and marketing insights',
  inputSchema: z.object({
    imageUrl: z.string().url().describe('URL of the image ad to analyze'),
    competitorName: z.string().optional().describe('Name of the competitor for context'),
    additionalContext: z.string().optional().describe('Additional context about the ad or campaign'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    analysis: imageAdAnalysisSchema.optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { imageUrl, competitorName, additionalContext } = context;

    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OPENAI_API_KEY not configured',
      };
    }

    try {
      // Fetch image and convert to base64
      const base64Image = await fetchImageAsBase64(imageUrl);

      const prompt = `You are an expert in visual advertising and marketing analysis. Analyze this image advertisement in comprehensive detail.

${competitorName ? `This ad is from ${competitorName}.` : ''}
${additionalContext ? `Additional context: ${additionalContext}` : ''}

CRITICAL INSTRUCTIONS:
1. Extract ALL text visible in the image, no matter how small
2. Describe ALL visual elements including layout, colors, imagery
3. Analyze the marketing strategy and persuasion techniques
4. Identify ALL brand elements and visual identity markers
5. Provide ACTIONABLE insights for marketers
6. Be EXHAUSTIVE and DETAILED in your analysis

=== TEXT EXTRACTION ===
Extract every piece of text in the image:
- Headlines and sub-headlines
- Body copy and descriptions
- Call-to-action buttons and links
- Disclaimers and fine print
- Brand names and taglines
- Prices and offers
- Any other text elements

=== VISUAL ANALYSIS ===
Describe the visual composition:
- Layout and hierarchy
- Color scheme and palette
- Images, illustrations, or graphics used
- Typography and font choices
- White space and balance
- Visual flow and eye movement path
- Overall aesthetic and style

=== MARKETING ANALYSIS ===
Analyze the marketing effectiveness:
- Persuasion techniques used
- Value proposition presentation
- Problem/solution framing
- Urgency and scarcity elements
- Social proof indicators
- Trust signals and credibility markers
- Differentiation from competitors

=== BRAND ELEMENTS ===
Identify all brand-related elements:
- Logo placement and prominence
- Brand colors and visual identity
- Brand voice and personality
- Consistency with brand guidelines
- Memorable brand elements

=== TARGET AUDIENCE ===
Infer the target audience:
- Demographics (age, gender, income level)
- Psychographics (interests, values, lifestyle)
- Pain points being addressed
- Aspirations being appealed to
- Language and imagery choices that resonate

=== EMOTIONAL APPEAL ===
Analyze the emotional tone:
- Primary emotion being evoked
- Secondary emotional undertones
- Urgency level
- Trust and safety signals
- Aspiration vs. fear-based messaging

=== COMPETITIVE INSIGHTS ===
Identify unique aspects:
- What makes this ad stand out
- Unique selling propositions
- Differentiation strategies
- Innovation in presentation
- Competitive advantages highlighted

Provide a comprehensive analysis that marketers can use to understand and learn from this advertisement.`;

      // Use OpenAI Vision to analyze the image
      const result = await generateObject({
        model: openai('gpt-5-mini'),
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image', image: base64Image },
            ],
          },
        ],
        schema: imageAdAnalysisSchema,
      });

      return {
        success: true,
        analysis: result.object,
      };
    } catch (error) {
      console.error('Error analyzing image ad:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze image ad',
      };
    }
  },
});