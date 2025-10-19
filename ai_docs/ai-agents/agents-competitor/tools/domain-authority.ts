import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

export const domainAuthority = createTool({
  id: 'domain-authority',
  description: 'Checks the domain authority and SEO metrics of a website using Apify',
  inputSchema: z.object({
    urls: z.array(z.string().url()).describe('URLs to check domain authority for'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    domains: z.array(z.object({
      domain: z.string(),
      authorityScore: z.number(),
      backlinksCount: z.number(),
      referringDomainsCount: z.number(),
      organicSearchTraffic: z.number(),
      backlinkScoreMetrics: z.object({
        score: z.number(),
        linkPower: z.number(),
        healthLabel: z.string(),
        naturalProfile: z.number(),
        organicTraffic: z.number(),
      }).optional(),
    })),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { urls } = context;
    
    if (!process.env.APIFY_TOKEN) {
      return {
        success: false,
        domains: [],
        error: 'APIFY_TOKEN not configured',
      };
    }

    try {
      // Start the Apify actor run
      const runResponse = await fetch(
        'https://api.apify.com/v2/acts/AgiQVQTuJTWOb7e90/runs',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
          },
          body: JSON.stringify({
            url: urls,
          }),
        }
      );

      if (!runResponse.ok) {
        const errorText = await runResponse.text();
        throw new Error(`Failed to start Apify actor: ${errorText}`);
      }

      const runData = await runResponse.json();
      const runId = runData.data.id;

      // Wait for the run to complete (poll every 5 seconds, max 2 minutes)
      let attempts = 0;
      const maxAttempts = 24;
      let runStatus = 'RUNNING';

      while (runStatus === 'RUNNING' && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        const statusResponse = await fetch(
          `https://api.apify.com/v2/acts/AgiQVQTuJTWOb7e90/runs/${runId}`,
          {
            headers: {
              'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
            },
          }
        );

        if (statusResponse.ok) {
          const statusData = await statusResponse.json();
          runStatus = statusData.data.status;
        }
        
        attempts++;
      }

      if (runStatus !== 'SUCCEEDED') {
        throw new Error(`Apify actor run failed with status: ${runStatus}`);
      }

      // Fetch the results from the dataset
      const datasetResponse = await fetch(
        `https://api.apify.com/v2/acts/AgiQVQTuJTWOb7e90/runs/${runId}/dataset/items`,
        {
          headers: {
            'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
          },
        }
      );

      if (!datasetResponse.ok) {
        throw new Error('Failed to fetch dataset results');
      }

      const datasetItems = await datasetResponse.json();
      
      // Format the domain authority data
      const domains = datasetItems.map((item: any) => ({
        domain: item.domain,
        authorityScore: item.authority_score || 0,
        backlinksCount: item.backlinks_count || 0,
        referringDomainsCount: item.referring_domains_count || 0,
        organicSearchTraffic: item.organic_search_traffic || 0,
        backlinkScoreMetrics: item.backlink_score_metrics ? {
          score: item.backlink_score_metrics.score || 0,
          linkPower: item.backlink_score_metrics.link_power || 0,
          healthLabel: item.backlink_score_metrics.health_label || 'Unknown',
          naturalProfile: item.backlink_score_metrics.natural_profile || 0,
          organicTraffic: item.backlink_score_metrics.organic_traffic || 0,
        } : undefined,
      }));

      return {
        success: true,
        domains,
      };
    } catch (error) {
      console.error('Domain authority checker error:', error);
      return {
        success: false,
        domains: [],
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});