import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { GoogleGenAI, Type, createUserContent, createPartFromUri } from '@google/genai';

// Define the analysis schema
const videoAnalysisSchema = z.object({
  // Existing fields
  summary: z.string().min(50).describe('Detailed summary of the video content (minimum 50 chars)'),
  key_messages: z.array(z.string()).min(1).describe('All main messages, benefits, and selling points from the video'),
  visual_elements: z.array(z.string()).min(1).describe('Detailed description of all visual elements, scenes, people, objects'),
  text_on_screen: z.array(z.string()).describe('Every single text displayed in the video, transcribed exactly'),
  call_to_action: z.string().optional().describe('All CTAs with exact wording'),
  target_audience: z.string().min(20).describe('Detailed analysis of target audience demographics and psychographics'),
  emotional_tone: z.string().min(10).describe('Nuanced description of mood, tone and emotional progression'),
  marketing_insights: z.string().min(30).describe('In-depth analysis of marketing strategies and techniques used'),
  competitive_advantages: z.string().min(20).describe('What makes this video/ad unique and effective'),
  duration: z.string().optional().describe('Exact video duration in seconds'),
  brand_elements: z.array(z.string()).describe('All brand elements: logos, colors, slogans, visual identity'),

  // Hook analysis fields
  hook_type: z.string().min(3).describe('Type of hook used (e.g., "Question", "Shocking Promise", "Pattern Interrupt", "Problem Statement", "Curiosity Gap")'),
  hook_score: z.number().min(1).max(10).describe('Hook effectiveness score from 1 to 10 based on attention-grabbing power, relevance, and clarity'),
  hook_analysis: z.string().min(30).describe('Detailed analysis of the hook\'s effectiveness and technique'),
  hook_duration: z.string().describe('Duration of hook in seconds (e.g., "3-5 seconds")'),

  // Problem/solution fields
  problem_presented: z.boolean().describe('Whether a problem is explicitly presented'),
  problem_timestamp: z.string().optional().describe('Approximate timestamp when problem is introduced (e.g., "0:05-0:15")'),
  problem_description: z.string().optional().describe('Description of the problem/pain point presented'),
  solution_timestamp: z.string().optional().describe('Approximate timestamp when solution/product is introduced (e.g., "0:15-0:30")'),
  solution_description: z.string().optional().describe('Description of how the product/solution is presented'),

  // Social proof and demonstration fields
  has_demonstration: z.boolean().describe('Whether product demo is included'),
  demonstration_details: z.string().optional().describe('Description of product demonstration if present'),
  has_testimonials: z.boolean().describe('Whether customer testimonials are included'),
  testimonial_details: z.string().optional().describe('Description of testimonials/social proof if present'),
  social_proof_elements: z.array(z.string()).describe('Array of social proof elements (e.g., "customer count", "star ratings", "expert endorsement")'),

  // CTA fields
  cta_verbal: z.string().optional().describe('Verbal call to action (spoken in video)'),
  cta_visual: z.string().optional().describe('Visual call to action (text on screen, buttons)'),
  cta_timestamp: z.string().optional().describe('Approximate timestamp of CTA (e.g., "0:55-1:00")'),
  cta_urgency: z.string().describe('Level of urgency in CTA ("High", "Medium", "Low")'),

  // Enhanced semantic analysis
  pain_points: z.array(z.string()).describe('Array of specific pain points mentioned (e.g., "wasting time", "losing money", "feeling overwhelmed")'),
  value_propositions: z.array(z.string()).describe('Array of value propositions/benefits promised'),
  sentiment_analysis: z.string().describe('Overall sentiment ("Urgent", "Educational", "Entertaining", "Inspirational", "Reassuring", "Authoritative")'),
  tone_evolution: z.string().optional().describe('How the tone evolves throughout the video'),

  // Video characteristics
  video_type: z.string().describe('Type of video production (e.g., "Face-to-Camera", "2D Animation", "3D Animation", "UGC", "Stock Footage", "Screen Recording", "Hybrid")'),
  pacing: z.string().describe('Video pacing ("Fast", "Medium", "Slow")'),
  scene_changes: z.number().min(0).describe('Approximate number of scene changes/cuts'),
  text_overlay: z.boolean().describe('Whether text overlays are used extensively'),
  subtitles_present: z.boolean().describe('Whether subtitles/captions are present'),
  graphic_elements: z.array(z.string()).describe('Array of graphic elements used (e.g., "arrows", "circles", "icons", "progress bars")'),
});

export const videoAnalysisAdvanced = createTool({
  id: 'video-analysis-advanced',
  description: 'Analyze any video (YouTube, direct URLs, or local files) using Google Gemini',
  inputSchema: z.object({
    videoSource: z.string().describe('YouTube URL, direct video URL (mp4, webm), or local file path'),
    analysisPrompt: z.string().optional().describe('Custom analysis prompt'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    analysis: videoAnalysisSchema.optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { videoSource, analysisPrompt } = context;

    if (!process.env.GOOGLE_API_KEY) {
      return {
        success: false,
        error: 'GOOGLE_API_KEY not configured',
      };
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });

      const defaultPrompt = `You are an expert in video advertising analysis. Analyze this video advertisement in comprehensive detail.

CRITICAL INSTRUCTIONS:
1. Watch the ENTIRE video from beginning to end
2. Analyze EVERY scene and transition
3. Note ALL text displayed
4. Identify ALL visual elements
5. Provide EXACT timestamps where possible (approximate is OK)
6. Be EXHAUSTIVE - capture every detail
7. Provide ACTIONABLE insights that marketers can use

=== STRUCTURAL ANALYSIS ===

HOOK ANALYSIS (First 3-5 seconds):
- hook_type: Identify the hook technique used. Examples: "Question", "Shocking Promise", "Pattern Interrupt", "Problem Statement", "Curiosity Gap", "Bold Claim", "Relatable Scenario", "Statistics", "Testimonial Opening"
- hook_score: Rate 1-10 based on: (1) Attention-grabbing power (does it stop the scroll?), (2) Relevance to target audience, (3) Clarity of message, (4) Emotional impact
- hook_analysis: Explain in detail WHY the hook is effective or ineffective. What makes it work? What could be improved?
- hook_duration: Exact or approximate duration in seconds (e.g., "3 seconds", "4-5 seconds")

PROBLEM/SOLUTION STRUCTURE:
- problem_presented: true/false - Is a problem explicitly presented?
- problem_timestamp: WHEN is the problem introduced? (e.g., "0:05-0:15", "0:03-0:08")
- problem_description: HOW is the problem framed? What pain points are highlighted? Be specific.
- solution_timestamp: WHEN is the solution/product introduced? (e.g., "0:15-0:30", "0:20-0:35")
- solution_description: HOW is the solution presented? What benefits are emphasized? How does it solve the problem?

SOCIAL PROOF & DEMONSTRATION:
- has_demonstration: true/false - Does the video include a product demo?
- demonstration_details: If yes, describe WHAT is demonstrated, HOW it's shown, and WHEN (timestamp)
- has_testimonials: true/false - Are there customer testimonials or reviews?
- testimonial_details: If yes, describe WHO gives the testimonial, WHAT they say, and WHEN (timestamp)
- social_proof_elements: List ALL social proof elements. Examples: "10,000+ customers", "5-star ratings", "expert endorsement", "media mentions", "certifications", "before/after comparisons", "user count", "success statistics"

CALL TO ACTION ANALYSIS:
- cta_verbal: EXACT wording of spoken CTAs (e.g., "Click the link below", "Sign up today", "Get started now")
- cta_visual: EXACT text from visual CTAs (buttons, on-screen text, overlays)
- cta_timestamp: WHEN does the CTA appear? (e.g., "0:55-1:00", "at end")
- cta_urgency: Rate as "High" (limited time, scarcity, FOMO), "Medium" (soft encouragement), or "Low" (gentle suggestion)

=== DISCOURSE & SEMANTIC ANALYSIS ===

- pain_points: Extract ALL pain points explicitly mentioned. Examples: "wasting time on manual tasks", "losing money to inefficiency", "feeling overwhelmed with work", "struggling to stay organized". Be exhaustive and specific.
- value_propositions: Extract ALL benefits and value propositions promised. Examples: "save 10 hours per week", "increase revenue by 30%", "simplify your workflow", "get results in 24 hours". List every promise made.
- sentiment_analysis: Classify the overall sentiment. Choose from: "Urgent" (create immediate action), "Educational" (teach and inform), "Entertaining" (humorous/fun), "Inspirational" (motivate and uplift), "Reassuring" (build trust/safety), "Authoritative" (expert positioning)
- tone_evolution: Describe HOW the tone changes throughout the video. Does it start urgent and become reassuring? Start educational and become entertaining? Be specific about the progression.

=== VISUAL & PRODUCTION ANALYSIS ===

- video_type: Classify the production style. Options: "Face-to-Camera" (person talking directly), "2D Animation" (motion graphics, explainer style), "3D Animation" (3D rendered), "UGC" (user-generated content, authentic/raw style), "Stock Footage" (compilation of stock clips), "Screen Recording" (software demo), "Hybrid" (mix of multiple styles)
- pacing: Rate as "Fast" (quick cuts, energetic), "Medium" (balanced rhythm), or "Slow" (deliberate, cinematic)
- scene_changes: Count the approximate number of scene changes/cuts. Be as accurate as possible.
- text_overlay: true/false - Are text overlays used extensively throughout the video?
- subtitles_present: true/false - Are subtitles/captions present?
- graphic_elements: List ALL graphic elements used. Examples: "arrows pointing to features", "circles highlighting benefits", "icons for each step", "progress bars", "checkmarks", "animated transitions", "emoji reactions", "price tags", "percentage badges"

=== EXISTING COMPREHENSIVE ANALYSIS ===

summary: Complete description of the video in minimum 100 words. Describe the scenario, characters, story told, scene transitions, narrative arc.

key_messages: EXHAUSTIVE list of ALL messages. Include: promises, benefits, sales arguments, product features, special offers, testimonials, statistics, guarantees. List EVERYTHING.

visual_elements: DETAILED description of EVERY visual element. Include: people (age, gender, expression, clothing), settings, objects, products shown, animations, graphics, icons, transitions, special effects, dominant colors, lighting, camera angles.

text_on_screen: ALL visible text, even partially visible. Include: titles, subtitles, captions, badges, prices, percentages, URLs, disclaimers, legal mentions. Transcribe EXACTLY as shown.

call_to_action: ALL calls to action. Exact text from buttons, links, instructions ("Click here", "Sign up", "Buy now", "Learn more", etc.).

target_audience: In-depth analysis of target audience. Age range, gender, socioeconomic status, interests, problems addressed, income level, lifestyle, pain points, aspirations.

emotional_tone: Nuanced description of tone. Is it urgent? Reassuring? Humorous? Inspiring? Authoritative? Friendly? How does it evolve?

marketing_insights: Analyze ALL techniques used: urgency, scarcity, social proof, authority, reciprocity, storytelling, comparison, testimonial, demonstration, problem-solution framework, FOMO, exclusivity, risk reversal.

competitive_advantages: What differentiates this ad? Creative innovation? Unique offer? Original angle? Production quality? Hook effectiveness? Unique positioning?

duration: EXACT video duration in seconds. Count them accurately.

brand_elements: ALL brand elements: logo (position, size, frequency of appearance), corporate colors (hex codes if identifiable), slogan, jingle, voiceover style, graphic style, fonts, brand personality.

QUALITY STANDARDS:
- Each major text field should have at least 50 words
- Timestamps should be provided for all temporal events (hook, problem, solution, demo, testimonial, CTA)
- Arrays should be comprehensive - capture every instance
- Be specific and actionable - marketers should be able to replicate what works
- If an element is not present (e.g., no testimonials), set the boolean to false and leave details empty - DO NOT hallucinate content

OUTPUT IN ENGLISH ONLY.`;

      const prompt = analysisPrompt || defaultPrompt;

      // Define response schema using Type
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          // Existing fields
          summary: { type: Type.STRING },
          key_messages: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          visual_elements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          text_on_screen: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          call_to_action: { type: Type.STRING },
          target_audience: { type: Type.STRING },
          emotional_tone: { type: Type.STRING },
          marketing_insights: { type: Type.STRING },
          competitive_advantages: { type: Type.STRING },
          duration: { type: Type.STRING },
          brand_elements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          // Hook analysis fields
          hook_type: { type: Type.STRING },
          hook_score: { type: Type.NUMBER },
          hook_analysis: { type: Type.STRING },
          hook_duration: { type: Type.STRING },
          // Problem/solution fields
          problem_presented: { type: Type.BOOLEAN },
          problem_timestamp: { type: Type.STRING },
          problem_description: { type: Type.STRING },
          solution_timestamp: { type: Type.STRING },
          solution_description: { type: Type.STRING },
          // Social proof and demonstration fields
          has_demonstration: { type: Type.BOOLEAN },
          demonstration_details: { type: Type.STRING },
          has_testimonials: { type: Type.BOOLEAN },
          testimonial_details: { type: Type.STRING },
          social_proof_elements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          // CTA fields
          cta_verbal: { type: Type.STRING },
          cta_visual: { type: Type.STRING },
          cta_timestamp: { type: Type.STRING },
          cta_urgency: { type: Type.STRING },
          // Enhanced semantic analysis
          pain_points: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          value_propositions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sentiment_analysis: { type: Type.STRING },
          tone_evolution: { type: Type.STRING },
          // Video characteristics
          video_type: { type: Type.STRING },
          pacing: { type: Type.STRING },
          scene_changes: { type: Type.NUMBER },
          text_overlay: { type: Type.BOOLEAN },
          subtitles_present: { type: Type.BOOLEAN },
          graphic_elements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        propertyOrdering: [
          // Existing fields
          'summary', 'key_messages', 'visual_elements', 'text_on_screen', 'call_to_action',
          'target_audience', 'emotional_tone', 'marketing_insights', 'competitive_advantages',
          'duration', 'brand_elements',
          // Hook analysis
          'hook_type', 'hook_score', 'hook_analysis', 'hook_duration',
          // Problem/solution
          'problem_presented', 'problem_timestamp', 'problem_description',
          'solution_timestamp', 'solution_description',
          // Social proof
          'has_demonstration', 'demonstration_details', 'has_testimonials',
          'testimonial_details', 'social_proof_elements',
          // CTA
          'cta_verbal', 'cta_visual', 'cta_timestamp', 'cta_urgency',
          // Semantic analysis
          'pain_points', 'value_propositions', 'sentiment_analysis', 'tone_evolution',
          // Video characteristics
          'video_type', 'pacing', 'scene_changes', 'text_overlay',
          'subtitles_present', 'graphic_elements'
        ],
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let uploadedFile: any = null;
      let videoPath: string;
      let mimeType = 'video/mp4';
      let needsCleanup = false;

      // Check if it's a YouTube URL
      const isYouTube = videoSource.includes('youtube.com/watch') || videoSource.includes('youtu.be/');

      if (isYouTube) {
        console.log('Analyzing YouTube video:', videoSource);
        console.log('Downloading YouTube video using JavaScript downloader (works in serverless)...');

        // Download YouTube video using the new abstraction layer with proper storage handling
        const { downloadVideoFromYouTube } = await import('../../lib/dashboard/video-downloader');
        const { getVideoStoragePath } = await import('../../lib/dashboard/video-storage');

        const tempFileName = `youtube-video-${Date.now()}`;
        needsCleanup = true;

        try {
          // Use the new YouTube downloader abstraction with creativeId
          const result = await downloadVideoFromYouTube(
            videoSource,
            tempFileName, // This will be used as the filename (without extension)
            2 // maxRetries
          );

          if (!result.success) {
            const errorMsg = result.error || 'Failed to download YouTube video from the provided URL.';
            console.error('Failed to download YouTube video:', errorMsg);
            return {
              success: false,
              error: `YouTube download failed: ${errorMsg}`,
            };
          }

          // Get the actual storage path for the downloaded video
          videoPath = getVideoStoragePath(`${tempFileName}.mp4`);

          console.log('Video downloaded successfully to:', videoPath);
          console.log('Public URL/path:', result.videoPath);
        } catch (downloadError) {
          const errorMsg = downloadError instanceof Error ? downloadError.message : 'Failed to download YouTube video.';
          console.error('Failed to download YouTube video:', downloadError);
          return {
            success: false,
            error: `YouTube download error: ${errorMsg}`,
          };
        }
      } else if (videoSource.startsWith('http://') || videoSource.startsWith('https://')) {
        // It's a URL - download the video first
        console.log('Downloading video from URL:', videoSource);

        const videoResponse = await fetch(videoSource);
        if (!videoResponse.ok) {
          throw new Error(`Failed to fetch video: ${videoResponse.statusText}`);
        }

        const videoBuffer = await videoResponse.arrayBuffer();
        mimeType = videoResponse.headers.get('content-type') || 'video/mp4';

        // Save to temporary file
        const fs = await import('fs/promises');
        const path = await import('path');
        const os = await import('os');

        const tempDir = os.tmpdir();
        const tempFileName = `video-${Date.now()}.${mimeType.split('/')[1] || 'mp4'}`;
        videoPath = path.join(tempDir, tempFileName);
        needsCleanup = true;

        await fs.writeFile(videoPath, Buffer.from(videoBuffer));
        console.log('Video saved to temp file:', videoPath);
      } else {
        // It's already a local file path
        videoPath = videoSource;

        // Determine MIME type from extension
        const path = await import('path');
        const ext = path.extname(videoSource).toLowerCase();
        const mimeTypes: Record<string, string> = {
          '.mp4': 'video/mp4',
          '.webm': 'video/webm',
          '.avi': 'video/avi',
          '.mov': 'video/quicktime',
          '.mkv': 'video/x-matroska',
          '.flv': 'video/x-flv',
          '.wmv': 'video/x-ms-wmv',
          '.m4v': 'video/x-m4v',
        };
        mimeType = mimeTypes[ext] || 'video/mp4';
      }

      // Upload the video using the correct API
      console.log('Uploading video to Gemini...');
      uploadedFile = await ai.files.upload({
        file: videoPath,
        config: { mimeType },
      });

      console.log(`Video uploaded. File name: ${uploadedFile.name}, URI: ${uploadedFile.uri}`);
      console.log(`File state: ${uploadedFile.state}`);

      // Wait for the file to be processed
      let fileState = uploadedFile.state;
      let retries = 0;
      const maxRetries = 60; // Wait up to 5 minutes (60 * 5 seconds)

      // Only wait if the file is in PROCESSING state
      if (fileState === 'PROCESSING') {
        console.log('File is processing, waiting...');
        while (fileState === 'PROCESSING' && retries < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
          retries++;

          // Try to get updated file status
          try {
            const filesList = await ai.files.list();
            // filesList is a Pager, we need to iterate through it
            for await (const file of filesList) {
              if (file.name === uploadedFile.name) {
                fileState = file.state;
                console.log(`File state after ${retries * 5} seconds: ${fileState}`);
                break;
              }
            }
          } catch {
            console.log('Could not check file status, proceeding anyway');
            fileState = 'ACTIVE'; // Assume it's ready if we can't check
          }
        }
      }

      if (fileState === 'FAILED') {
        throw new Error('Video processing failed. The file may be too large or in an unsupported format.');
      }

      if (fileState === 'PROCESSING' && retries >= maxRetries) {
        console.warn('File still processing after timeout, attempting to use anyway...');
      }

      console.log('Video processing complete. Analyzing...');

      // Analyze the uploaded video using createUserContent and createPartFromUri
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: createUserContent([
          createPartFromUri(uploadedFile.uri, uploadedFile.mimeType || mimeType),
          prompt,
        ]),
        config: {
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.7,
          topP: 0.95,
          maxOutputTokens: 32000,
        },
      });

      // Clean up temp file if we created one
      if (needsCleanup) {
        // Use cleanupVideo utility for consistent cleanup (works on both local and serverless)
        const { cleanupVideo } = await import('../../lib/dashboard/video-storage');
        await cleanupVideo(videoPath);
      }

      // Also try to delete the uploaded file from Gemini
      // Note: The delete might not be available or might fail, that's ok
      try {
        if (ai.files.delete) {
          await ai.files.delete(uploadedFile.name);
          console.log('Uploaded file deleted from Gemini');
        }
      } catch {
        // It's ok if deletion fails, files expire after 48 hours anyway
        console.log('Could not delete uploaded file (will expire in 48h)');
      }

      const analysisText = response.text;
      console.log('Raw Gemini response:', analysisText);

      // Parse the structured JSON response
      let analysis;
      try {
        analysis = typeof analysisText === 'string' ? JSON.parse(analysisText) : analysisText;
        console.log('Parsed analysis:', JSON.stringify(analysis, null, 2));
      } catch (parseError) {
        console.error('Failed to parse structured response:', parseError);
        console.error('Raw response was:', analysisText);
        // Fallback to basic structure with new fields
        analysis = {
          summary: analysisText || 'Failed to analyze video',
          key_messages: [],
          visual_elements: [],
          text_on_screen: [],
          target_audience: 'Unknown',
          emotional_tone: 'Unknown',
          marketing_insights: 'Analysis failed',
          competitive_advantages: 'Analysis failed',
          brand_elements: [],
          hook_type: 'Unknown',
          hook_score: 1,
          hook_analysis: 'Analysis failed',
          hook_duration: 'Unknown',
          problem_presented: false,
          has_demonstration: false,
          has_testimonials: false,
          social_proof_elements: [],
          cta_urgency: 'Unknown',
          pain_points: [],
          value_propositions: [],
          sentiment_analysis: 'Unknown',
          video_type: 'Unknown',
          pacing: 'Unknown',
          scene_changes: 0,
          text_overlay: false,
          subtitles_present: false,
          graphic_elements: [],
        };
      }

      // Validate with Zod schema
      const validatedAnalysis = videoAnalysisSchema.parse({
        // Existing fields
        summary: analysis.summary || 'No summary available',
        key_messages: analysis.key_messages || [],
        visual_elements: analysis.visual_elements || [],
        text_on_screen: analysis.text_on_screen || [],
        call_to_action: analysis.call_to_action || undefined,
        target_audience: analysis.target_audience || 'Unknown',
        emotional_tone: analysis.emotional_tone || 'Unknown',
        marketing_insights: analysis.marketing_insights || 'No insights available',
        competitive_advantages: analysis.competitive_advantages || 'No advantages identified',
        duration: analysis.duration || undefined,
        brand_elements: analysis.brand_elements || [],
        // Hook analysis fields
        hook_type: analysis.hook_type || 'Unknown',
        hook_score: analysis.hook_score || 1,
        hook_analysis: analysis.hook_analysis || 'No hook analysis available',
        hook_duration: analysis.hook_duration || 'Unknown',
        // Problem/solution fields
        problem_presented: analysis.problem_presented ?? false,
        problem_timestamp: analysis.problem_timestamp || undefined,
        problem_description: analysis.problem_description || undefined,
        solution_timestamp: analysis.solution_timestamp || undefined,
        solution_description: analysis.solution_description || undefined,
        // Social proof and demonstration fields
        has_demonstration: analysis.has_demonstration ?? false,
        demonstration_details: analysis.demonstration_details || undefined,
        has_testimonials: analysis.has_testimonials ?? false,
        testimonial_details: analysis.testimonial_details || undefined,
        social_proof_elements: analysis.social_proof_elements || [],
        // CTA fields
        cta_verbal: analysis.cta_verbal || undefined,
        cta_visual: analysis.cta_visual || undefined,
        cta_timestamp: analysis.cta_timestamp || undefined,
        cta_urgency: analysis.cta_urgency || 'Unknown',
        // Enhanced semantic analysis
        pain_points: analysis.pain_points || [],
        value_propositions: analysis.value_propositions || [],
        sentiment_analysis: analysis.sentiment_analysis || 'Unknown',
        tone_evolution: analysis.tone_evolution || undefined,
        // Video characteristics
        video_type: analysis.video_type || 'Unknown',
        pacing: analysis.pacing || 'Unknown',
        scene_changes: analysis.scene_changes ?? 0,
        text_overlay: analysis.text_overlay ?? false,
        subtitles_present: analysis.subtitles_present ?? false,
        graphic_elements: analysis.graphic_elements || [],
      });

      return {
        success: true,
        analysis: validatedAnalysis,
      };
    } catch (error) {
      console.error('Video analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze video',
      };
    }
  },
});