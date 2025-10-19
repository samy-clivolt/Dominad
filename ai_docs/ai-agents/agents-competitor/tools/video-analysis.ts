import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { GoogleGenAI, Type, createUserContent, createPartFromUri } from '@google/genai';
import ytdl from '@distube/ytdl-core';

// Define the analysis schema
const videoAnalysisSchema = z.object({
  summary: z.string().describe('Brief summary of the video content'),
  key_messages: z.array(z.string()).describe('Main messages or points from the video'),
  visual_elements: z.array(z.string()).describe('Key visual elements, scenes, or graphics'),
  text_on_screen: z.array(z.string()).describe('Any text displayed in the video'),
  call_to_action: z.string().optional().describe('Main CTA if present'),
  target_audience: z.string().describe('Inferred target audience'),
  emotional_tone: z.string().describe('Overall mood and tone'),
  marketing_insights: z.string().describe('Marketing strategy insights'),
  competitive_advantages: z.string().describe('What makes this video/ad unique'),
  duration: z.string().optional().describe('Video duration if available'),
  brand_elements: z.array(z.string()).describe('Brand elements like logos, colors, slogans'),
});

export const videoAnalysis = createTool({
  id: 'video-analysis',
  description: 'Analyze YouTube marketing videos using Google Gemini (works with unlisted/private videos)',
  inputSchema: z.object({
    videoSource: z.string().describe('YouTube video URL (e.g., https://www.youtube.com/watch?v=...)'),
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
      console.error('GOOGLE_API_KEY environment variable not found');
      return {
        success: false,
        error: 'GOOGLE_API_KEY not configured. Please set the GOOGLE_API_KEY environment variable.',
      };
    }

    // Validate it's a YouTube URL
    if (!videoSource.includes('youtube.com/watch') && !videoSource.includes('youtu.be/')) {
      return {
        success: false,
        error: 'Please provide a valid YouTube URL (e.g., https://www.youtube.com/watch?v=...)',
      };
    }

    try {
      console.log('Starting video analysis with GOOGLE_API_KEY:', process.env.GOOGLE_API_KEY ? 'present' : 'missing');
      
      const ai = new GoogleGenAI({
        apiKey: process.env.GOOGLE_API_KEY,
      });

      const defaultPrompt = `Analyze this marketing video and extract comprehensive information for competitive analysis.
      
      Provide a detailed analysis including:
      - summary: Brief overview of the video content
      - key_messages: ALL main messages or selling points
      - visual_elements: Key scenes, graphics, animations, people, objects
      - text_on_screen: ALL text overlays, captions, titles visible in the video
      - call_to_action: Main CTA if present
      - target_audience: Who this video targets (demographics, interests)
      - emotional_tone: Overall mood and sentiment
      - marketing_insights: Strategic insights about the campaign
      - competitive_advantages: What makes this video unique or effective
      - duration: Video length if available
      - brand_elements: ALL logos, colors, taglines, brand names used
      
      Be thorough and extract ALL text and visual elements visible in the video.`;

      const prompt = analysisPrompt || defaultPrompt;

      // Define response schema using Type
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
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
        },
        propertyOrdering: ['summary', 'key_messages', 'visual_elements', 'text_on_screen', 'call_to_action', 'target_audience', 'emotional_tone', 'marketing_insights', 'competitive_advantages', 'duration', 'brand_elements'],
      };

      console.log('Analyzing YouTube video:', videoSource);
      
      // First, try direct YouTube URL analysis (works for public videos)
      let response;
      const model = 'gemini-2.5-flash';
      
      try {
        console.log('Attempting direct YouTube analysis...');
        const contents = [
          {
            role: 'user',
            parts: [
              {
                fileData: {
                  fileUri: videoSource,
                  mimeType: 'video/youtube',
                }
              },
              {
                text: prompt,
              },
            ],
          },
        ];
        
        response = await ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        console.log('✅ Direct YouTube analysis successful (public video)');
      } catch (directError: any) {
        console.log('Direct YouTube analysis failed (likely unlisted/private video):', directError.message?.substring(0, 100));
        console.log('Downloading video with @distube/ytdl-core...');
        
        // Download the video using @distube/ytdl-core
        const fs = await import('fs/promises');
        const path = await import('path');
        const os = await import('os');
        const stream = await import('stream');
        const { promisify } = await import('util');
        const pipeline = promisify(stream.pipeline);
        
        const tempDir = os.tmpdir();
        const tempFileName = `youtube-${Date.now()}.mp4`;
        const videoPath = path.join(tempDir, tempFileName);
        
        try {
          // Get video info first
          console.log('Getting video info...');
          const info = await ytdl.getInfo(videoSource);
          console.log(`Video title: ${info.videoDetails.title}`);
          console.log(`Duration: ${info.videoDetails.lengthSeconds} seconds`);
          
          // Download the video
          console.log('Downloading video...');
          const videoStream = ytdl(videoSource, {
            quality: 'highest',
            filter: 'videoandaudio',
          });
          
          const writeStream = (await import('fs')).createWriteStream(videoPath);
          await pipeline(videoStream, writeStream);
          
          console.log('Video downloaded successfully to:', videoPath);
          
          // Get file size
          const stats = await fs.stat(videoPath);
          console.log(`Video file size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
          
          // Upload the video to Gemini
          console.log('Uploading video to Gemini...');
          const uploadedFile = await ai.files.upload({
            file: videoPath,
            config: { mimeType: 'video/mp4' },
          });
          
          console.log(`Video uploaded. File name: ${uploadedFile.name}, URI: ${uploadedFile.uri}`);
          
          // Wait for processing if needed
          let fileState = uploadedFile.state;
          let retries = 0;
          const maxRetries = 60;
          
          if (fileState === 'PROCESSING') {
            console.log('File is processing, waiting...');
            while (fileState === 'PROCESSING' && retries < maxRetries) {
              await new Promise(resolve => setTimeout(resolve, 5000));
              retries++;
              
              try {
                const filesList = await ai.files.list();
                for await (const file of filesList) {
                  if (file.name === uploadedFile.name) {
                    fileState = file.state;
                    console.log(`File state after ${retries * 5} seconds: ${fileState}`);
                    break;
                  }
                }
              } catch (err) {
                console.log('Could not check file status, proceeding anyway');
                fileState = 'ACTIVE' as any;
              }
            }
          }
          
          if (fileState === 'FAILED') {
            throw new Error('Video processing failed');
          }
          
          console.log('Video ready for analysis');
          
          // Analyze the uploaded video
          response = await ai.models.generateContent({
            model,
            contents: createUserContent([
              createPartFromUri(uploadedFile.uri!, 'video/mp4'),
              prompt,
            ]),
            config: {
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
          
          // Clean up
          try {
            await fs.unlink(videoPath);
            console.log('Temp file deleted');
          } catch (err) {
            console.warn('Failed to delete temp file:', err);
          }
          
          try {
            if (ai.files.delete && uploadedFile.name) {
              await ai.files.delete({ name: uploadedFile.name });
              console.log('Uploaded file deleted from Gemini');
            }
          } catch (err) {
            console.log('Could not delete uploaded file (will expire in 48h)');
          }
          
          console.log('✅ Download and upload analysis successful');
        } catch (downloadError) {
          console.error('Failed to download/upload video:', downloadError);
          
          // Clean error messages
          let errorMessage = 'Failed to analyze video';
          if (downloadError instanceof Error) {
            if (downloadError.message.includes('Status code: 410')) {
              errorMessage = 'This video is no longer available (deleted or private without access)';
            } else if (downloadError.message.includes('Status code: 403')) {
              errorMessage = 'Access denied to this video (private or age-restricted)';
            } else if (downloadError.message.includes('Status code: 404')) {
              errorMessage = 'Video not found';
            } else if (downloadError.message.includes('Could not find player config')) {
              errorMessage = 'Could not access video data (may be private or region-restricted)';
            } else {
              errorMessage = downloadError.message;
            }
          }
          
          throw new Error(errorMessage);
        }
      }
      
      console.log('Gemini API response received');

      const analysisText = response.text;
      console.log('Response text length:', analysisText ? analysisText.length : 0, 'characters');
      
      // Parse the structured JSON response
      let analysis;
      try {
        analysis = typeof analysisText === 'string' ? JSON.parse(analysisText) : analysisText;
        console.log('Successfully parsed structured JSON response');
      } catch (parseError) {
        console.error('Failed to parse structured response:', parseError);
        
        // Fallback to basic structure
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
        };
      }

      // Validate with Zod schema
      const validatedAnalysis = videoAnalysisSchema.parse({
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
      });

      return {
        success: true,
        analysis: validatedAnalysis,
      };
    } catch (error: any) {
      console.error('=== VIDEO ANALYSIS ERROR ===');
      console.error('Error type:', error?.constructor?.name);
      console.error('Error message:', error?.message);
      console.error('===========================');
      
      // Better error messages
      let errorMessage = 'Failed to analyze video';
      
      if (error.message?.includes('PERMISSION_DENIED') || error.message?.includes('403')) {
        errorMessage = 'Permission denied. Please check your API key has access to video analysis.';
      } else if (error.message?.includes('404')) {
        errorMessage = 'Video not found. Please check the YouTube URL is correct.';
      } else if (error.message?.includes('429')) {
        errorMessage = 'Rate limit exceeded. Please try again later.';
      } else if (error.message?.includes('not available')) {
        errorMessage = 'This video is not available for analysis.';
      } else if (error.message?.includes('Requires valid user credentials')) {
        errorMessage = 'Invalid API key. Please check that your GOOGLE_API_KEY is valid.';
      } else if (error.message?.includes('FAILED_PRECONDITION')) {
        errorMessage = 'API key authentication failed. Make sure you are using a valid Google AI Studio API key.';
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      console.log('Returning error message:', errorMessage);
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  },
});