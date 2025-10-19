# Chore: Enhanced Structured Video Analysis with Marketing Breakdown

## Chore Description
Enhance the `video-analysis-advanced` tool to provide a comprehensive structural breakdown of video advertisements with actionable marketing insights. The tool will now analyze videos in a more granular way, identifying specific temporal sections (hook, problem, solution, social proof, CTA) and providing detailed scoring and analysis for each component. The output will be a clear, scannable analysis card that marketers can quickly digest and act upon.

**Key Enhancements:**
1. **Structural Video Breakdown (Temporal Analysis)**:
   - **Hook Analysis**: Identify and analyze the first 3-5 seconds, determine hook type (question, shocking promise, pattern interrupt, etc.), and provide a "Hook Score" (1-10)
   - **Problem/Solution Identification**: Detect when the problem is presented and when the solution (product) is introduced, with timestamps
   - **Demonstration/Social Proof Detection**: Identify product demo passages, customer testimonials, and social proof elements
   - **Call to Action (CTA) Detection**: Detect verbal and visual CTAs at the end of the video with exact wording

2. **Discourse and Tone Analysis**:
   - **Keywords and Semantics**: Extract key selling arguments and pain points mentioned (e.g., "save time", "save money", "be more productive")
   - **Sentiment Analysis**: Determine if the tone is urgent, educational, entertaining, or inspirational

3. **Visual Analysis Enhancement**:
   - **Video Type Classification**: Identify if it's face-to-camera, 2D/3D animation, UGC (User Generated Content), or stock footage compilation
   - **Pacing Analysis**: Detect the number of scene changes and determine if the pacing is fast or slow
   - **On-screen Elements**: Identify overlaid text, subtitles, arrows, graphic elements for attention

4. **Updated API Response**: Modify `/api/analyze-video-ad/route.ts` to return the enhanced structured analysis

**User Deliverable**: A clear, scannable analysis card per video that breaks down the ad into actionable marketing elements, formatted in English.

## Relevant Files
Use these files to resolve the chore:

### Files to Modify

- **`src/mastra/tools/video-analysis-advanced.ts`** (PRIMARY FILE)
  - This is the core Mastra tool that uses Google Gemini 2.5 Pro to analyze videos
  - Currently provides general marketing analysis (summary, key messages, visual elements, etc.)
  - Needs enhancement to include structural breakdown with temporal analysis
  - The prompt needs to be updated to request hook analysis, problem/solution detection, CTA detection, etc.
  - The output schema (Zod schema and Google Gen AI Type schema) needs to be expanded to include new fields
  - All analysis text should be in English (update French prompt to English)

- **`src/app/api/analyze-video-ad/route.ts`**
  - API endpoint that calls the video-analysis-advanced tool and saves results to the database
  - Currently saves analysis to `ad_insights` table with `aiAnalysis` field
  - Needs to be updated to handle the new enhanced analysis structure
  - The response shape should include the new structural breakdown fields
  - No major logic changes needed, but ensure it properly handles the expanded analysis data

- **`src/lib/dashboard/types.ts`**
  - Contains TypeScript type definitions for the application
  - The `VideoAnalysisResult` interface (lines 338-350) needs to be expanded to include:
    - Hook analysis fields (hook_type, hook_score, hook_analysis)
    - Problem/solution fields (problem_timestamp, problem_description, solution_timestamp, solution_description)
    - Social proof fields (testimonials, demonstrations)
    - CTA fields (cta_verbal, cta_visual, cta_timestamp)
    - Video classification (video_type, pacing, scene_changes)
    - Pain points array
    - Sentiment score
  - This type is used throughout the application to ensure type safety

- **`src/components/dashboard/ads/AdAnalysisCard.tsx`** (OPTIONAL - for better UX)
  - Component that displays the AI analysis results in the UI
  - Currently displays the basic analysis fields in Card components
  - Should be updated to display the new structural breakdown sections
  - Add sections for: Hook Analysis (with score badge), Problem/Solution Timeline, Social Proof, CTA Analysis, Video Characteristics
  - Use Accordion or Tabs to organize the expanded content
  - Make the analysis highly scannable with icons, badges, and color-coding

### Files to Reference (Read-Only)

- **`src/lib/db/schema.ts`** (lines 208-229)
  - Contains the `adInsights` table schema with the `aiAnalysis` JSONB column
  - The JSONB column can store any JSON structure, so no schema changes needed
  - Referenced to understand how analysis data is stored

- **`src/lib/db/repositories/ad-insights.ts`** (lines 169-205)
  - Repository functions for creating and retrieving video analysis insights
  - The `createVideoAnalysisInsight` function saves the analysis to the database
  - No changes needed, but referenced to understand data flow

- **`README.md`**
  - Project overview and setup instructions
  - Referenced to understand the tech stack and dependencies

### New Files

No new files need to be created. All changes are modifications to existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update TypeScript Type Definitions
Update the `VideoAnalysisResult` interface in `src/lib/dashboard/types.ts` to include all new analysis fields:

- Add hook analysis fields:
  - `hook_type: string` - Type of hook used (e.g., "Question", "Shocking Promise", "Pattern Interrupt", "Problem Statement", "Curiosity Gap")
  - `hook_score: number` - Hook effectiveness score from 1-10
  - `hook_analysis: string` - Detailed analysis of the hook's effectiveness and technique
  - `hook_duration: string` - Duration of hook in seconds (e.g., "3-5 seconds")

- Add problem/solution fields:
  - `problem_presented: boolean` - Whether a problem is explicitly presented
  - `problem_timestamp?: string` - Approximate timestamp when problem is introduced (e.g., "0:05-0:15")
  - `problem_description?: string` - Description of the problem/pain point presented
  - `solution_timestamp?: string` - Approximate timestamp when solution/product is introduced (e.g., "0:15-0:30")
  - `solution_description?: string` - Description of how the product/solution is presented

- Add social proof and demonstration fields:
  - `has_demonstration: boolean` - Whether product demo is included
  - `demonstration_details?: string` - Description of product demonstration if present
  - `has_testimonials: boolean` - Whether customer testimonials are included
  - `testimonial_details?: string` - Description of testimonials/social proof if present
  - `social_proof_elements: string[]` - Array of social proof elements (e.g., "customer count", "star ratings", "expert endorsement")

- Add CTA fields:
  - `cta_verbal?: string` - Verbal call to action (spoken in video)
  - `cta_visual?: string` - Visual call to action (text on screen, buttons)
  - `cta_timestamp?: string` - Approximate timestamp of CTA (e.g., "0:55-1:00")
  - `cta_urgency: string` - Level of urgency in CTA ("High", "Medium", "Low")

- Add enhanced semantic analysis:
  - `pain_points: string[]` - Array of specific pain points mentioned (e.g., "wasting time", "losing money", "feeling overwhelmed")
  - `value_propositions: string[]` - Array of value propositions/benefits promised
  - `sentiment_analysis: string` - Overall sentiment ("Urgent", "Educational", "Entertaining", "Inspirational", "Reassuring", "Authoritative")
  - `tone_evolution?: string` - How the tone evolves throughout the video

- Add video characteristics:
  - `video_type: string` - Type of video production (e.g., "Face-to-Camera", "2D Animation", "3D Animation", "UGC", "Stock Footage", "Screen Recording", "Hybrid")
  - `pacing: string` - Video pacing ("Fast", "Medium", "Slow")
  - `scene_changes: number` - Approximate number of scene changes/cuts
  - `text_overlay: boolean` - Whether text overlays are used extensively
  - `subtitles_present: boolean` - Whether subtitles/captions are present
  - `graphic_elements: string[]` - Array of graphic elements used (e.g., "arrows", "circles", "icons", "progress bars")

- Keep all existing fields (summary, key_messages, visual_elements, text_on_screen, call_to_action, target_audience, emotional_tone, marketing_insights, competitive_advantages, duration, brand_elements)

- Ensure all new fields are properly typed and documented with JSDoc comments

### Step 2: Update Video Analysis Tool Schema
Update the Zod schema and Google Gen AI Type schema in `src/mastra/tools/video-analysis-advanced.ts`:

- **Update the `videoAnalysisSchema` Zod schema** (lines 6-18):
  - Add all new fields from Step 1 with appropriate Zod validators
  - Use `.min()` validators for string fields to ensure quality responses
  - Use `.describe()` to provide clear descriptions for the AI model
  - Mark optional fields with `.optional()`
  - Example: `hook_score: z.number().min(1).max(10).describe('Hook effectiveness score from 1 to 10')`

- **Update the `responseSchema` Google Gen AI Type schema** (lines 82-110):
  - Add all new fields with appropriate Type definitions (Type.STRING, Type.NUMBER, Type.BOOLEAN, Type.ARRAY)
  - Ensure the structure matches the Zod schema
  - Update the `propertyOrdering` array to include new fields in logical order

- Keep the existing schema fields intact - only add new fields

### Step 3: Update Video Analysis Prompt (English)
Replace the French prompt with a comprehensive English prompt in `src/mastra/tools/video-analysis-advanced.ts` (lines 45-77):

- **Create a new English prompt** that instructs the AI to analyze:
  1. **Hook Analysis (First 3-5 seconds)**:
     - Identify the hook technique used
     - Determine hook type (Question, Shocking Promise, Pattern Interrupt, Problem Statement, Curiosity Gap, etc.)
     - Provide a hook effectiveness score (1-10) based on attention-grabbing power, relevance, and clarity
     - Explain why the hook is effective or ineffective

  2. **Structural Breakdown**:
     - Identify WHEN (timestamps) the problem is presented
     - Describe HOW the problem is framed
     - Identify WHEN the solution/product is introduced
     - Describe HOW the solution is presented
     - Detect product demonstrations with timing
     - Identify testimonials and social proof elements with timing

  3. **Call to Action Analysis**:
     - Extract EXACT wording of verbal CTAs (spoken)
     - Extract EXACT wording of visual CTAs (on-screen text, buttons)
     - Determine CTA timing (approximate timestamp)
     - Assess CTA urgency level (High/Medium/Low)

  4. **Discourse and Semantic Analysis**:
     - Extract ALL pain points explicitly mentioned (e.g., "waste time", "lose money", "feel frustrated")
     - Extract ALL value propositions and benefits promised
     - List key selling arguments and their order
     - Analyze the overall sentiment and tone (Urgent, Educational, Entertaining, Inspirational, etc.)
     - Describe how the tone evolves throughout the video

  5. **Visual and Production Analysis**:
     - Classify the video type (Face-to-Camera, 2D/3D Animation, UGC, Stock Footage, Screen Recording, Hybrid)
     - Analyze the pacing (Fast/Medium/Slow)
     - Count approximate scene changes/cuts
     - Identify text overlays, subtitles, and graphic elements (arrows, circles, icons, etc.)
     - Note production quality indicators

  6. **Keep existing analysis requirements**:
     - Comprehensive summary
     - All key messages
     - All visual elements
     - All text on screen
     - Target audience analysis
     - Brand elements
     - Marketing insights
     - Competitive advantages

- **Prompt structure should emphasize**:
  - Watch the ENTIRE video from start to finish
  - Provide EXACT timestamps where possible (approximate is OK)
  - Be EXHAUSTIVE - capture every detail
  - Provide ACTIONABLE insights that marketers can use
  - Use ENGLISH for all output

- Keep the prompt professional and clear for optimal AI performance

### Step 4: Update Video Analysis API Response
Update `src/app/api/analyze-video-ad/route.ts` to ensure it properly handles the enhanced analysis:

- **Verify the API endpoint** (lines 21-100):
  - Ensure it calls `videoAnalysisAdvanced.execute()` correctly
  - Verify it saves the full analysis object to the database via `createVideoAnalysisInsight`
  - Ensure the response includes all new fields from the enhanced analysis
  - Add additional error handling for parsing the expanded analysis structure

- **Update response shape** if needed:
  - The API should return the full `VideoAnalysisResult` with all new fields
  - Ensure TypeScript types are properly applied to the response
  - No major logic changes needed - just ensure compatibility with expanded schema

- **Add logging** for new fields to help with debugging:
  - Log hook score and type
  - Log detected timestamps for problem/solution/CTA
  - Log video type classification

### Step 5: Update AdAnalysisCard UI Component (Optional but Recommended)
Enhance `src/components/dashboard/ads/AdAnalysisCard.tsx` to display the new structural analysis in a clear, scannable format:

- **Add new sections** for the structural breakdown:
  1. **Hook Analysis Section**:
     - Display hook type as a badge
     - Show hook score with color-coding (1-3: red, 4-6: yellow, 7-8: light green, 9-10: dark green)
     - Show hook analysis text
     - Display hook duration

  2. **Video Structure Timeline**:
     - Create a visual timeline showing:
       - Problem presentation (timestamp + description)
       - Solution introduction (timestamp + description)
       - Demonstrations (timestamp + details)
       - Testimonials (timestamp + details)
       - CTA (timestamp + exact wording)
     - Use icons for each section (⚠️ Problem, ✅ Solution, 🎬 Demo, 💬 Testimonial, 🎯 CTA)

  3. **Pain Points & Value Props**:
     - Display pain points as red/orange badges
     - Display value propositions as green badges
     - Show them side-by-side for comparison

  4. **Video Characteristics**:
     - Show video type with icon
     - Show pacing with visual indicator (Fast: ⚡️⚡️⚡️, Medium: ⚡️⚡️, Slow: ⚡️)
     - Show scene changes count
     - List graphic elements as chips

  5. **Sentiment & Tone**:
     - Display sentiment as a prominent badge with color
     - Show tone evolution as descriptive text

- **Keep existing sections**:
  - Summary, Key Messages, Visual Elements, Text on Screen, Target Audience, Marketing Insights, Competitive Advantages, Brand Elements

- **Improve scannability**:
  - Use Accordion or Tabs to organize content (prevent overwhelming the user)
  - Add icons for each section
  - Use color-coding for scores and sentiment
  - Use badges, chips, and visual indicators
  - Add a "Quick Summary" section at the top with key metrics (Hook Score, Video Type, Pacing, CTA Urgency)

- **Maintain responsive design** and ensure the component works on all screen sizes

### Step 6: Test with Sample Videos
Test the enhanced tool with various video types:

- **Test with different video styles**:
  - Face-to-camera talking head video
  - Animated explainer video
  - UGC/testimonial style video
  - Product demo video
  - Stock footage compilation

- **Verify all fields are populated**:
  - Check that hook_score is between 1-10
  - Verify timestamps are provided (even if approximate)
  - Ensure pain_points and value_propositions arrays are populated
  - Verify video_type classification is accurate
  - Check that scene_changes count is reasonable

- **Test edge cases**:
  - Very short videos (< 15 seconds)
  - Very long videos (> 2 minutes)
  - Videos without clear hook
  - Videos without explicit CTA
  - Videos without testimonials or demos

- **Validate API response**:
  - Verify the API returns all new fields
  - Check that data is saved correctly to the database
  - Ensure the UI displays all new sections properly

### Step 7: Run Validation Commands
Execute validation commands to ensure the chore is complete with zero regressions:

- Run TypeScript compilation to catch type errors
- Run linting to ensure code quality
- Build the application to verify production readiness
- Manually test the video analysis flow end-to-end

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Verify TypeScript compilation with no type errors
- `pnpm lint` - Ensure code follows ESLint rules with no warnings
- `pnpm build` - Build the application successfully for production
- Manual Testing:
  1. Start the dev server: `pnpm dev`
  2. Navigate to a competitor detail page with video ads
  3. Open the Ad Detail Dialog for a video ad
  4. Click "Analyze Video" (or wait for auto-analysis)
  5. Verify the analysis loads successfully
  6. Check that all new sections appear in the UI:
     - Hook Analysis with score
     - Video Structure Timeline with timestamps
     - Pain Points and Value Propositions
     - Video Characteristics
     - Sentiment Analysis
  7. Verify the analysis is in English
  8. Verify the analysis is detailed and actionable
  9. Check the browser console for errors
  10. Verify the database record includes all new fields: `sqlite3 dev.db "SELECT ai_analysis FROM ad_insights WHERE category='ai-marketing-analysis' LIMIT 1;" | jq`

## Notes

### Key Design Decisions

1. **Temporal Analysis Approach**: The tool relies on Gemini 2.5 Pro's native video understanding capabilities to identify temporal segments. Gemini can "watch" the video and provide approximate timestamps without requiring frame-by-frame analysis.

2. **Hook Score Criteria**: The hook score (1-10) should be based on:
   - Attention-grabbing power (does it stop the scroll?)
   - Relevance to target audience (does it address their needs?)
   - Clarity (is the message immediately clear?)
   - Emotional impact (does it create curiosity, urgency, or connection?)

3. **English Output**: All analysis output should be in English to match the requirement. The current French prompt needs to be completely replaced.

4. **Backward Compatibility**: All existing fields remain in the schema to ensure backward compatibility with any existing code or stored analyses.

5. **JSONB Storage**: The SQLite database stores the analysis as JSON text in the `ai_analysis` column, which can accommodate any JSON structure without schema changes.

### Performance Considerations

- **Analysis Time**: Video analysis with Gemini 2.5 Pro can take 30-90 seconds depending on video length and complexity
- **Rate Limiting**: Consider implementing rate limiting on the `/api/analyze-video-ad` endpoint to prevent abuse
- **Caching**: The system already checks for existing analysis before calling the API, which prevents duplicate processing
- **Token Usage**: The expanded prompt and response will increase token usage per analysis - monitor costs

### Future Enhancements

- Add A/B testing comparison to compare hooks, CTAs, and structures across different ads
- Add temporal heatmaps to visualize where key elements appear in the video timeline
- Add script extraction to transcribe the exact spoken words (requires additional tooling)
- Add frame-by-frame analysis for identifying specific visual patterns (requires additional tooling)
- Add competitive benchmarking to compare hook scores and structures across competitors
- Export analysis as PDF report with visual timeline graphics

### Dependencies

- **Google Gemini API**: Requires `GOOGLE_API_KEY` environment variable
- **yt-dlp**: Required for downloading YouTube videos (should be installed per README)
- **@google/genai**: Already installed for video analysis
- **Zod**: Already installed for schema validation
- **shadcn/ui components**: Already installed (Card, Badge, Accordion, etc.)

### Important Notes

- The tool should gracefully handle videos that don't follow the traditional hook → problem → solution → CTA structure
- If certain elements are not present (e.g., no testimonials), the tool should mark those fields as `false` or leave them empty rather than hallucinating content
- Timestamps should be approximate (e.g., "0:05-0:15") since precise frame-level accuracy is not required
- The analysis should be actionable - marketers should be able to immediately understand what makes the ad effective and how to replicate or counter it
