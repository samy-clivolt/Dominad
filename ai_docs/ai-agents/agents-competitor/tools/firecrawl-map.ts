import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

export const firecrawlMap = createTool({
  id: 'firecrawl-map',
  description: 'Maps website URLs to discover pages. Use search param to find specific pages (e.g. "prix", "produits", "avis", "tarifs")',
  inputSchema: z.object({
    url: z.string().url().describe('The base URL to start mapping from'),
    search: z.string().optional().describe('Search for specific URLs (e.g. "prix", "produits", "avis", "tarifs")'),
    limit: z.number().default(10).describe('Maximum number of links to return (applied client-side), do not exceed 15'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    links: z.array(z.string()).optional(),
    totalLinks: z.number().optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { url, search, limit } = context;
    
    if (!process.env.FIRECRAWL_API_KEY) {
      return {
        success: false,
        error: 'FIRECRAWL_API_KEY not configured',
      };
    }

    try {
      const logMessage = search 
        ? `Searching for "${search}" pages on ${url}...`
        : `Mapping website structure for ${url}...`;
      console.log(logMessage);
      
      // Only send url and search params (as per documentation)
      const requestBody: any = { url };
      if (search) {
        requestBody.search = search;
      }
      
      const response = await fetch('https://api.firecrawl.dev/v1/map', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Firecrawl map failed: ${errorText}`);
      }

      const data = await response.json();
      const allLinks = data.links || [];
      
      // Apply limit on client side (API doesn't support limit param)
      const links = allLinks.slice(0, limit);
      
      if (search) {
        console.log(`Found ${allLinks.length} URLs matching "${search}", returning top ${links.length}`);
      } else {
        console.log(`Found ${allLinks.length} URLs total, returning first ${links.length}`);
      }
      
      return {
        success: true,
        links: links,
        totalLinks: allLinks.length,
      };
    } catch (error) {
      console.error('Firecrawl map error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});