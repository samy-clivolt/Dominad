import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { imageAnalysisAgent } from '../agents/imageAnalysisAgent';

// Define the analysis schema
const analysisSchema = z.object({
  text_extracted: z.array(z.string()).describe('All text found in the image'),
  visual_description: z.string().describe('Description of visual elements'),
  marketing_analysis: z.string().describe('Marketing strategy insights'),
  brand_elements: z.array(z.string()).describe('Brand elements detected'),
  call_to_action: z.string().describe('Main CTA identified'),
  target_audience: z.string().describe('Inferred target demographics'),
  emotional_tone: z.string().describe('Overall mood/sentiment'),
  competitive_insights: z.string().describe('What makes this ad unique'),
});

export const imageAnalysis = createTool({
  id: 'image-analysis',
  description: 'Analyze marketing images to extract text, visual elements, and marketing insights',
  inputSchema: z.object({
    imageUrl: z.string().describe('URL of the image to analyze'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    analysis: analysisSchema.optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { imageUrl } = context;
    
    try {
      // Fetch the image and convert to base64
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        throw new Error(`Failed to fetch image: ${imageResponse.statusText}`);
      }
      
      const imageBuffer = await imageResponse.arrayBuffer();
      const base64Image = Buffer.from(imageBuffer).toString('base64');
      const contentType = imageResponse.headers.get('content-type') || 'image/jpeg';
      
      // Use the proper format for image analysis with structured output
      const result = await imageAnalysisAgent.generate(
        [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                image: `data:${contentType};base64,${base64Image}`,
                mimeType: contentType,
              },
              {
                type: 'text',
                text: `Analyze this marketing creative and extract all relevant information for competitive analysis.
                
                Provide:
                - text_extracted: ALL text visible in the image
                - visual_description: main visual elements and composition
                - marketing_analysis: strategic insights about the campaign
                - brand_elements: logos, colors, fonts detected
                - call_to_action: main CTA text
                - target_audience: inferred audience demographics
                - emotional_tone: overall mood and sentiment
                - competitive_insights: what makes this ad unique or effective`,
              },
            ],
          },
        ],
        {
          output: analysisSchema, // Use Zod schema for structured output
        }
      );

      // Use the structured object directly
      return {
        success: true,
        analysis: result.object,
      };
    } catch (error) {
      console.error('Image analysis tool error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze image',
      };
    }
  },
});