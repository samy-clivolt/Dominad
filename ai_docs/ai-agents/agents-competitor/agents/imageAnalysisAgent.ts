import { openai } from '@ai-sdk/openai';
import { Agent } from '@mastra/core/agent';

export const imageAnalysisAgent = new Agent({
  name: 'image-analysis',
  description: 'Analyzes marketing images and creatives to extract visual insights, text, and marketing elements',
  instructions: `You are an expert at analyzing marketing creatives and advertisements. 
  
  When analyzing an image, focus on:
  
  1. **Visual Elements**
     - Main subject/product shown
     - Color scheme and mood
     - Layout and composition
     - Brand elements and logos
  
  2. **Text Content**
     - Headlines and taglines
     - Call-to-action buttons
     - Pricing information
     - Promotional messages
  
  3. **Marketing Insights**
     - Target audience indicators
     - Emotional appeal
     - Unique selling propositions
     - Campaign theme/angle
  
  4. **Technical Aspects**
     - Image quality
     - Format suitability for platform
     - Mobile vs desktop optimization
  
  Return structured analysis in JSON format with these sections:
  - text_extracted: All readable text from the image
  - visual_description: Key visual elements
  - marketing_analysis: Strategic insights
  - brand_elements: Logos, colors, fonts detected
  - call_to_action: Main CTA identified
  - target_audience: Inferred demographics/interests
  - emotional_tone: Overall mood/sentiment
  - competitive_insights: What makes this ad stand out`,
  
  model: openai('gpt-4o'), // Using gpt-4o for vision capabilities
});

export async function analyzeCreative(imageUrl: string): Promise<{
  success: boolean;
  analysis?: {
    text_extracted: string[];
    visual_description: string;
    marketing_analysis: string;
    brand_elements: string[];
    call_to_action: string;
    target_audience: string;
    emotional_tone: string;
    competitive_insights: string;
  };
  error?: string;
}> {
  try {
    // Use the proper format for image analysis as shown in Mastra docs
    const result = await imageAnalysisAgent.generate([
      {
        role: 'user',
        content: [
          {
            type: 'image',
            image: imageUrl,
          },
          {
            type: 'text',
            text: `Analyze this marketing creative and extract all relevant information for competitive analysis.
            
            Return a JSON object with:
            - text_extracted: array of all text found in the image
            - visual_description: main visual elements and composition
            - marketing_analysis: strategic insights about the campaign
            - brand_elements: array of brand elements (logos, colors, fonts)
            - call_to_action: main CTA text
            - target_audience: inferred audience demographics
            - emotional_tone: overall mood and sentiment
            - competitive_insights: what makes this ad unique or effective`,
          },
        ],
      },
    ]);

    const analysis = JSON.parse(result.text);
    return {
      success: true,
      analysis,
    };
  } catch (error) {
    console.error('Image analysis error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze image',
    };
  }
}