import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { GoogleGenAI, Type, createUserContent, createPartFromUri } from '@google/genai';

// Define the analysis schema
const videoAnalysisSchema = z.object({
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

      const defaultPrompt = `Tu es un expert en analyse publicitaire vidéo. Cette vidéo est une publicité Facebook.

INSTRUCTIONS CRITIQUES:
1. Regarde TOUTE la vidéo du début à la fin
2. Analyse CHAQUE scène et transition
3. Note TOUS les textes affichés
4. Identifie TOUS les éléments visuels

Pour chaque champ, fournis des informations DÉTAILLÉES et COMPLÈTES:

summary: Description complète de la vidéo en minimum 100 mots. Décris le scénario, les personnages, l'histoire racontée, les transitions entre scènes.

key_messages: Liste EXHAUSTIVE de TOUS les messages. Inclus: les promesses, bénéfices, arguments de vente, caractéristiques produit, offres spéciales, témoignages, statistiques, garanties.

visual_elements: Description DÉTAILLÉE de CHAQUE élément visuel. Inclus: personnes (âge, genre, expression, vêtements), décors, objets, produits montrés, animations, graphiques, icônes, transitions, effets spéciaux, couleurs dominantes.

text_on_screen: TOUS les textes visibles, même partiellement. Inclus: titres, sous-titres, légendes, badges, prix, pourcentages, URLs, disclaimers, mentions légales. Transcris EXACTEMENT.

call_to_action: TOUS les appels à l'action. Texte exact des boutons, liens, instructions ("Cliquez ici", "Inscrivez-vous", "Achetez maintenant", etc.).

target_audience: Analyse approfondie du public visé. Âge, genre, CSP, centres d'intérêt, problématiques adressées, niveau de revenus, style de vie.

emotional_tone: Description nuancée du ton. Est-ce urgent? Rassurant? Humoristique? Inspirant? Autoritaire? Amical? Comment évolue-t-il?

marketing_insights: Analyse TOUTES les techniques utilisées: urgence, rareté, preuve sociale, autorité, réciprocité, storytelling, comparaison, témoignage, démonstration, problème-solution.

competitive_advantages: Qu'est-ce qui différencie cette pub? Innovation créative? Offre unique? Angle original? Production de qualité?

duration: Durée EXACTE en secondes (compte-les).

brand_elements: TOUS les éléments de marque: logo (position, taille, fréquence), couleurs corporate (codes hex si possible), slogan, jingle, voix-off, style graphique, police.

IMPORTANT: Si tu donnes moins de 50 mots par champ principal, tu n'as pas assez analysé. Sois EXHAUSTIF.`;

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

      let response;
      let uploadedFile: any = null;

      // Check if it's a YouTube URL
      const isYouTube = videoSource.includes('youtube.com/watch') || videoSource.includes('youtu.be/');

      if (isYouTube) {
        console.log('Analyzing YouTube video:', videoSource);
        
        // For YouTube videos, use direct URL
        response = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          contents: [
            prompt,
            {
              fileData: {
                fileUri: videoSource,
                mimeType: 'video/youtube',
              },
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema,
            temperature: 0.7,
            topP: 0.95,
            maxOutputTokens: 32000,
          },
        });
      } else {
        // For other video sources (URLs or local files)
        let videoPath: string;
        let mimeType = 'video/mp4';

        if (videoSource.startsWith('http://') || videoSource.startsWith('https://')) {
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
            } catch (err) {
              console.log('Could not check file status, proceeding anyway:', err);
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
        response = await ai.models.generateContent({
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
        if (videoSource.startsWith('http://') || videoSource.startsWith('https://')) {
          const fs = await import('fs/promises');
          try {
            await fs.unlink(videoPath);
            console.log('Temp file deleted');
          } catch (err) {
            console.warn('Failed to delete temp file:', err);
          }
        }
        
        // Also try to delete the uploaded file from Gemini
        // Note: The delete might not be available or might fail, that's ok
        try {
          if (ai.files.delete) {
            await ai.files.delete(uploadedFile.name);
            console.log('Uploaded file deleted from Gemini');
          }
        } catch (err) {
          // It's ok if deletion fails, files expire after 48 hours anyway
          console.log('Could not delete uploaded file (will expire in 48h)');
        }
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
    } catch (error) {
      console.error('Video analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze video',
      };
    }
  },
});