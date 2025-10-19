import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// Schema for competitor analysis (for reference/documentation)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const competitorAnalysisSchema = z.object({
  // Offres et promotions
  promotions: z.array(z.object({
    title: z.string(),
    description: z.string(),
    discount: z.string().optional(),
    validUntil: z.string().optional(),
    code: z.string().optional(),
  })).optional(),
  
  // Proposition de valeur
  valueProposition: z.object({
    headline: z.string(),
    subheadline: z.string().optional(),
    uniqueSellingPoints: z.array(z.string()),
    guarantees: z.array(z.string()).optional(),
  }),
  
  // Produits/Services principaux
  products: z.array(z.object({
    name: z.string(),
    description: z.string().optional(),
    price: z.string().optional(),
    category: z.string().optional(),
    isNew: z.boolean().optional(),
  })).optional(),
  
  // Preuve sociale
  socialProof: z.object({
    testimonials: z.array(z.object({
      author: z.string(),
      content: z.string(),
      rating: z.number().optional(),
    })).optional(),
    customerCount: z.string().optional(),
    trustedByLogos: z.array(z.string()).optional(),
    certifications: z.array(z.string()).optional(),
  }).optional(),
  
  // CTAs principaux
  callsToAction: z.array(z.object({
    text: z.string(),
    type: z.enum(['primary', 'secondary', 'trial', 'demo', 'contact']),
    url: z.string().optional(),
  })),
  
  // Informations de contact
  contactInfo: z.object({
    email: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    supportHours: z.string().optional(),
  }).optional(),
});

export const firecrawlScrapeWithSchema = createTool({
  id: 'firecrawl-scrape-with-schema',
  description: 'Scrapes competitor websites and extracts structured marketing data using a predefined e-commerce schema',
  inputSchema: z.object({
    url: z.string().url().describe('URL of the competitor website to analyze'),
    systemPrompt: z.string().optional().describe('System prompt to guide the extraction'),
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
    const { url, systemPrompt } = context;
    
    if (!process.env.FIRECRAWL_API_KEY) {
      return {
        success: false,
        error: 'FIRECRAWL_API_KEY not configured',
      };
    }

    // Fixed JSON schema for competitor analysis
    const schema = {
      type: 'object',
      properties: {
        promotions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              discount: { type: 'string' },
              validUntil: { type: 'string' },
              code: { type: 'string' },
            },
            required: ['title', 'description'],
          },
        },
        valueProposition: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            subheadline: { type: 'string' },
            uniqueSellingPoints: {
              type: 'array',
              items: { type: 'string' },
            },
            guarantees: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['headline', 'uniqueSellingPoints'],
        },
        products: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              description: { type: 'string' },
              price: { type: 'string' },
              category: { type: 'string' },
              isNew: { type: 'boolean' },
            },
            required: ['name'],
          },
        },
        socialProof: {
          type: 'object',
          properties: {
            testimonials: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  author: { type: 'string' },
                  content: { type: 'string' },
                  rating: { type: 'number' },
                },
                required: ['author', 'content'],
              },
            },
            customerCount: { type: 'string' },
            trustedByLogos: {
              type: 'array',
              items: { type: 'string' },
            },
            certifications: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
        callsToAction: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              type: {
                type: 'string',
                enum: ['primary', 'secondary', 'trial', 'demo', 'contact'],
              },
              url: { type: 'string' },
            },
            required: ['text', 'type'],
          },
        },
        contactInfo: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            phone: { type: 'string' },
            address: { type: 'string' },
            supportHours: { type: 'string' },
          },
        },
      },
      required: ['valueProposition', 'callsToAction'],
    };
    
    const defaultSystemPrompt = `You are analyzing a competitor's website for a digital marketing agency. 
    Extract all relevant marketing information including:
    - Current promotions and special offers
    - Main value proposition and unique selling points
    - Product/service offerings with pricing when available
    - Social proof elements (testimonials, customer numbers, certifications)
    - Call-to-action buttons and their purposes
    - Contact information and support availability
    
    Focus on information that would be useful for competitive analysis and marketing strategy.`;

    try {
      console.log(`Scraping ${url} with structured extraction...`);
      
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
            schema,
            systemPrompt: systemPrompt || defaultSystemPrompt,
          },
          onlyMainContent: false,
          timeout: 120000,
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

      console.log(`Successfully extracted structured data from ${url}`);

      return {
        success: true,
        data: {
          json: result.data?.json,
          metadata: result.data?.metadata,
        },
      };
    } catch (error) {
      console.error('Firecrawl scrape with schema error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});