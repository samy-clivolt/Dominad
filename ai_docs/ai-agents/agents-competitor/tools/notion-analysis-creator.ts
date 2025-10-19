import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { Client } from '@notionhq/client';

const inputSchema = z.object({
  competitorPageId: z.string().describe('The Notion page ID of the competitor'),
  analysesDatabaseId: z.string().describe('The ID of the Analyses database for this competitor'),
  platform: z.enum(['Facebook', 'Google', 'Web']).describe('The platform being analyzed'),
  competitorName: z.string().describe('Name of the competitor'),
  analysisType: z.string().optional().describe('Type of analysis being performed'),
});

const outputSchema = z.object({
  success: z.boolean(),
  analysisPageId: z.string().describe('The ID of the created analysis page'),
  createdAt: z.string(),
  error: z.string().optional(),
});

export const notionAnalysisCreator = createTool({
  id: 'notion-analysis-creator',
  description: 'Creates a new analysis entry in the Notion database for a competitor analysis',
  inputSchema,
  outputSchema,
  execute: async ({ context }) => {
    const { competitorPageId, analysesDatabaseId, platform, competitorName } = context;
    
    if (!process.env.NOTION_API_KEY) {
      return {
        success: false,
        analysisPageId: '',
        createdAt: new Date().toISOString(),
        error: 'NOTION_API_KEY environment variable is not set',
      };
    }

    try {
      const notion = new Client({
        auth: process.env.NOTION_API_KEY,
      });

      // Create a new page in the Analyses database
      const createdPage = await notion.pages.create({
        parent: {
          type: 'database_id',
          database_id: analysesDatabaseId,
        },
        properties: {
          // Title property - Changed from 'Titre de la page' to 'Titre'
          'Titre': {
            title: [
              {
                type: 'text',
                text: {
                  content: `📊 Analyse ${platform} - ${competitorName} - ${new Date().toLocaleDateString('fr-FR')}`,
                },
              },
            ],
          },
          // Plateforme
          'Plateforme': {
            select: {
              name: platform,
            },
          },
          // Statut
          'Statut': {
            select: {
              name: 'En cours',
            },
          },
          // Note: Removed 'Concurrent' relation as it doesn't exist in the Analyses database
          // The competitor relationship is handled through the parent page structure
        },
        children: [
          {
            object: 'block',
            type: 'heading_1',
            heading_1: {
              rich_text: [
                {
                  type: 'text',
                  text: {
                    content: `📊 Analyse ${platform} - ${competitorName}`,
                  },
                },
              ],
            },
          },
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [
                {
                  type: 'text',
                  text: {
                    content: `Analyse en cours... Cette page sera mise à jour automatiquement avec le rapport complet.`,
                  },
                  annotations: {
                    italic: true,
                    color: 'gray',
                  },
                },
              ],
            },
          },
          {
            object: 'block',
            type: 'divider',
            divider: {},
          },
        ],
      });

      console.log(`Created analysis page for ${competitorName} on ${platform}: ${createdPage.id}`);

      return {
        success: true,
        analysisPageId: createdPage.id,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error creating Notion analysis page:', error);
      return {
        success: false,
        analysisPageId: '',
        createdAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});