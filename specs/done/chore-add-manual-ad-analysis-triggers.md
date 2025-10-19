# Chore: Add Manual Ad Analysis Triggers with Image and Text Analysis Support

## Chore Description
Currently, the AdDetailDialog automatically triggers `analyze-landing-page` and `analyze-video-ad` analysis when opened. This needs to be changed to manual triggers via buttons. Additionally, we need to add support for analyzing image ads (similar to `ai_docs/ai-agents/agents-competitor/tools/image-analysis.ts`) and text ads (using an agent similar to `src/mastra/agents/analysis-agent.ts`). All analysis types should produce structured output that can be rendered in the AI Marketing Analysis section of the dialog.

## Relevant Files
Use these files to resolve the chore:

- `src/components/dashboard/ads/AdDetailDialog.tsx` - Main dialog component that needs modification to add manual trigger buttons and handle new analysis types
- `src/components/dashboard/ads/AdAnalysisCard.tsx` - Component that renders AI analysis results, needs updates to handle image and text ad analysis
- `src/app/api/analyze-landing-page/route.ts` - Existing landing page analysis API endpoint for reference
- `src/app/api/analyze-video-ad/route.ts` - Existing video analysis API endpoint for reference
- `src/lib/dashboard/types.ts` - Type definitions, needs new types for image and text analysis results
- `src/lib/db/repositories/ad-insights.ts` - Repository for storing ad insights, needs new methods for image/text analysis
- `src/lib/db/schema.ts` - Database schema for ad_insights table, may need updates for new analysis types

### New Files
- `src/app/api/analyze-image-ad/route.ts` - New API endpoint for image ad analysis
- `src/app/api/analyze-text-ad/route.ts` - New API endpoint for text ad analysis
- `src/mastra/tools/image-ad-analysis.ts` - New Mastra tool for analyzing image ads
- `src/mastra/tools/text-ad-analysis.ts` - New Mastra tool for analyzing text ads
- `src/components/dashboard/ads/ImageAdAnalysisCard.tsx` - New component for rendering image ad analysis
- `src/components/dashboard/ads/TextAdAnalysisCard.tsx` - New component for rendering text ad analysis

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Define Type Definitions for New Analysis Results
- Open `src/lib/dashboard/types.ts`
- Add `ImageAdAnalysisResult` interface with fields: text_extracted, visual_description, marketing_analysis, brand_elements, call_to_action, target_audience, emotional_tone, competitive_insights
- Add `TextAdAnalysisResult` interface with fields: headline_analysis, description_analysis, value_propositions, pain_points, call_to_action, target_audience, emotional_tone, competitive_advantages, marketing_insights, keywords_used
- Export both new interfaces

### 2. Create Image Ad Analysis Tool
- Create `src/mastra/tools/image-ad-analysis.ts`
- Import necessary dependencies (createTool from @mastra/core/tools, z from zod, openai from @ai-sdk/openai)
- Define the analysis schema using zod with all fields from ImageAdAnalysisResult
- Create the tool that fetches images, converts to base64, and analyzes using OpenAI's vision model
- Handle proxy URLs properly (check if URL needs proxying based on CORS requirements)
- Export the tool for use in API route

### 3. Create Text Ad Analysis Tool
- Create `src/mastra/tools/text-ad-analysis.ts`
- Import necessary dependencies
- Define the analysis schema using zod with all fields from TextAdAnalysisResult
- Create the tool that analyzes text content (title, description, variations) using GPT-4
- Include logic to extract and analyze headlines, descriptions from ad variations
- Export the tool for use in API route

### 4. Update Database Repository Methods
- Open `src/lib/db/repositories/ad-insights.ts`
- Add `createImageAnalysisInsight` method to store image ad analysis
- Add `createTextAnalysisInsight` method to store text ad analysis
- Add `getImageAnalysisByAdId` method to retrieve image analysis
- Add `getTextAnalysisByAdId` method to retrieve text analysis
- Ensure methods handle the new analysis types in the jsonb columns

### 5. Create Image Ad Analysis API Endpoint
- Create `src/app/api/analyze-image-ad/route.ts`
- Implement POST handler that validates input (adId, imageUrl, competitorId)
- Check for existing analysis before triggering new analysis
- Call the image-ad-analysis tool
- Store results using repository method
- Implement GET handler to retrieve existing analysis
- Include proper error handling and logging

### 6. Create Text Ad Analysis API Endpoint
- Create `src/app/api/analyze-text-ad/route.ts`
- Implement POST handler that validates input (adId, title, description, variations, competitorId)
- Check for existing analysis before triggering new analysis
- Call the text-ad-analysis tool with ad content
- Store results using repository method
- Implement GET handler to retrieve existing analysis
- Include proper error handling and logging

### 7. Create Image Ad Analysis Display Component
- Create `src/components/dashboard/ads/ImageAdAnalysisCard.tsx`
- Create component that accepts ImageAdAnalysisResult as prop
- Display extracted text in a readable format
- Show visual description and brand elements
- Display marketing insights and competitive analysis
- Use badges, cards, and accordions for organized display
- Follow the design patterns from AdAnalysisCard.tsx

### 8. Create Text Ad Analysis Display Component
- Create `src/components/dashboard/ads/TextAdAnalysisCard.tsx`
- Create component that accepts TextAdAnalysisResult as prop
- Display headline and description analysis
- Show value propositions and pain points
- Display marketing insights and target audience
- Use badges, cards, and accordions for organized display
- Follow the design patterns from AdAnalysisCard.tsx

### 9. Update AdAnalysisCard to Support All Ad Types
- Open `src/components/dashboard/ads/AdAnalysisCard.tsx`
- Import the new ImageAdAnalysisCard and TextAdAnalysisCard components
- Update props interface to accept imageAnalysis and textAnalysis
- Add conditional rendering based on analysis type
- Ensure proper loading and error states for all analysis types
- Keep existing video and landing page analysis functionality intact

### 10. Modify AdDetailDialog to Add Manual Trigger Buttons
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Remove automatic analysis triggers from useEffect (lines 81-111)
- Add state for image and text analysis results, loading, and error states
- Create `analyzeAd` function that determines ad type and calls appropriate analysis endpoint
- Add "Analyze Ad" button in the AI Analysis section that triggers analysis based on ad type
- Keep landing page analysis as a separate button (already exists)
- Update the conditional rendering to show appropriate analysis based on ad type
- Ensure buttons show loading state during analysis
- Display appropriate analysis component based on ad type

### 11. Test Integration and Edge Cases
- Verify that video ads still show video analysis when manually triggered
- Test image ads with various formats (ensure proxy works for CORS-blocked images)
- Test text ads with multiple variations
- Verify landing page analysis still works independently
- Check that all analysis results persist in database
- Test error handling for failed analyses
- Ensure loading states work correctly for all analysis types

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm dev` - Start the development server and verify no build errors
- `pnpm build` - Build the application to ensure no TypeScript errors
- `pnpm lint` - Run linting to ensure code quality
- Manual testing: Open an ad with video type, click analyze, verify video analysis works
- Manual testing: Open an ad with image type, click analyze, verify image analysis works
- Manual testing: Open an ad with text type, click analyze, verify text analysis works
- Manual testing: Click analyze landing page button, verify it works independently
- Manual testing: Refresh page after analysis, verify results are loaded from database

## Notes
- The analysis should only trigger when user clicks the button, not automatically on dialog open
- Image analysis needs to handle CORS issues by using the existing proxy infrastructure
- Text analysis should consider all variations of the ad, not just the main title/description
- All analysis results should be stored in the database for future retrieval
- The UI should clearly indicate which type of analysis is being performed
- Consider rate limiting to prevent excessive API calls to OpenAI/Gemini
- Ensure proper error messages are shown to users when analysis fails
- The structured output from agents is critical for consistent UI rendering