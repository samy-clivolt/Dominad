import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

export const firecrawlScrapeWithPrompt = createTool({
  id: 'firecrawl-scrape-with-prompt',
  description: 'Scrapes websites and extracts structured data using a flexible prompt without predefined schema',
  inputSchema: z.object({
    url: z.string().url().describe('URL of the website to scrape'),
    prompt: z.string().describe('Prompt describing what data to extract'),
    systemPrompt: z.string().optional().describe('System prompt to provide additional context'),
    onlyMainContent: z.boolean().default(false).describe('Only process main content of the page'),
    timeout: z.number().default(120000).describe('Timeout in milliseconds'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    data: z.object({
      json: z.any().optional(),
      metadata: z.object({
        title: z.string().optional(),
        description: z.string().optional(),
        sourceURL: z.string().optional(),
      }).optional(),
    }).optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { url, prompt, systemPrompt, onlyMainContent, timeout } = context;
    
    if (!process.env.FIRECRAWL_API_KEY) {
      return {
        success: false,
        error: 'FIRECRAWL_API_KEY not configured',
      };
    }

    const defaultSystemPrompt = `You are a web data extraction specialist. 
    Extract the requested information from the webpage in a well-structured JSON format.
    Be thorough and accurate in your extraction.`;

    try {
      console.log(`Scraping ${url} with prompt: "${prompt}"`);
      
      const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.FIRECRAWL_API_KEY}`,
        },
        body: JSON.stringify({
          url,
          formats: ['json'],
          jsonOptions: {
            prompt,
            systemPrompt: systemPrompt || defaultSystemPrompt,
          },
          onlyMainContent,
          timeout,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Firecrawl API error: ${errorText}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Scraping failed');
      }

      console.log(`Successfully extracted data from ${url}`);

      return {
        success: true,
        data: {
          json: result.data?.json,
          metadata: result.data?.metadata,
        },
      };
    } catch (error) {
      console.error('Firecrawl scrape with prompt error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});