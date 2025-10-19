import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// Optimized schema for reduced output size
const optimizedGoogleAdSchema = z.object({
  advertiserId: z.string(),
  creativeId: z.string(),
  advertiserName: z.string(),
  adType: z.string(),
  targeting: z.array(z.string()).describe('List of included targeting types'),
  stats: z.object({
    dateRange: z.object({
      start: z.string(),
      end: z.string(),
    }).optional(),
    totalImpressions: z.object({
      min: z.number(),
      max: z.number(),
    }).optional(),
    topRegions: z.array(z.object({
      name: z.string(),
      impressionsMax: z.number(),
    })).optional().describe('Top 3 regions by impressions'),
    platforms: z.array(z.string()).optional().describe('List of platforms used'),
  }).optional(),
  variationUrls: z.array(z.string()).describe('Extracted URLs from variations'),
});

// Helper functions for data transformation
function extractIncludedTargeting(targeting: any): string[] {
  if (!targeting) return [];
  
  const included: string[] = [];
  if (targeting.demographics?.included) included.push('demographics');
  if (targeting.locations?.included) included.push('locations');
  if (targeting.contextSignals?.included) included.push('contextSignals');
  if (targeting.customerLists?.included) included.push('customerLists');
  if (targeting.interests?.included) included.push('interests');
  
  return included;
}

function simplifyStats(stats: any): any {
  if (!stats) return undefined;
  
  const simplified: any = {};
  
  // Date range - only show last active month
  if (stats.dateRange) {
    const startDate = stats.dateRange.startDate ? 
      stats.dateRange.startDate.split('T')[0] : 
      stats.dateRange.start ? 
        stats.dateRange.start.toString().substring(0,4) + '-' + 
        stats.dateRange.start.toString().substring(4,6) + '-' + 
        stats.dateRange.start.toString().substring(6,8) : 
        undefined;
    
    const endDate = stats.dateRange.endDate ? 
      stats.dateRange.endDate.split('T')[0] : 
      stats.dateRange.end ? 
        stats.dateRange.end.toString().substring(0,4) + '-' + 
        stats.dateRange.end.toString().substring(4,6) + '-' + 
        stats.dateRange.end.toString().substring(6,8) : 
        undefined;
    
    if (startDate && endDate) {
      simplified.dateRange = {
        start: startDate,
        end: endDate,
      };
    }
  }
  
  // Total impressions
  if (stats.impressions?.total) {
    simplified.totalImpressions = {
      min: parseInt(stats.impressions.total.min || '0'),
      max: parseInt(stats.impressions.total.max || '0'),
    };
  }
  
  // Top regions - only France and real countries, no Unknown regions
  if (stats.impressions?.byRegion) {
    const regions = stats.impressions.byRegion
      .filter((r: any) => r.impressions && !r.regionName.toLowerCase().includes('unknown'))
      .sort((a: any, b: any) => {
        const aMax = parseInt(a.impressions?.max || '0');
        const bMax = parseInt(b.impressions?.max || '0');
        return bMax - aMax;
      })
      .slice(0, 1) // Only keep top region (usually France)
      .map((r: any) => ({
        name: r.regionName,
        impressionsMax: parseInt(r.impressions?.max || '0'),
      }));
    
    if (regions.length > 0) {
      simplified.topRegions = regions;
    }
  }
  
  // Platforms
  if (stats.impressions?.byRegion) {
    const platforms = new Set<string>();
    stats.impressions.byRegion.forEach((region: any) => {
      if (region.byPlatform) {
        region.byPlatform.forEach((platform: any) => {
          platforms.add(platform.platformName);
        });
      }
    });
    
    if (platforms.size > 0) {
      simplified.platforms = Array.from(platforms);
    }
  }
  
  return simplified;
}

function extractVariationUrls(variations: any[]): string[] {
  if (!variations || !Array.isArray(variations)) return [];
  
  const urls: string[] = [];
  
  variations.forEach(variation => {
    // Extract from textAdMetadata iframe
    if (variation.textAdMetadata?.iframeUrl) {
      const match = variation.textAdMetadata.iframeUrl.match(/src='([^']+)'/);
      if (match) urls.push(match[1]);
    }
    
    // Extract YouTube URLs
    if (variation.youtubeMetadata?.youtubeUrl) {
      urls.push(variation.youtubeMetadata.youtubeUrl);
    }
    
    // Extract search ad URLs
    if (variation.searchMetadata?.finalUrl) {
      urls.push(variation.searchMetadata.finalUrl);
    }
  });
  
  return urls;
}

export const googleAdsScraper = createTool({
  id: 'google-ads-scraper',
  description: 'Scrapes Google ads from a competitor using Google Ad Transparency via Apify',
  inputSchema: z.object({
    advertiserId: z.string().describe('Google Advertiser ID (e.g., AR18374950271655182337)'),
    adPlatform: z.enum(['1', '2', '3', '4', '5'])
      .default('3')
      .describe('Platform: 1=Play, 2=Maps, 3=Search, 4=Shopping, 5=YouTube'),
    maxPages: z.number().default(1).describe('Maximum number of pages to scrape'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    ads: z.array(optimizedGoogleAdSchema),
    totalCount: z.number(),
    advertiserName: z.string().optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { advertiserId, adPlatform, maxPages } = context;
    
    if (!process.env.APIFY_TOKEN) {
      return {
        success: false,
        ads: [],
        totalCount: 0,
        error: 'APIFY_TOKEN not configured',
      };
    }

    try {
      // Start the Apify actor run
      const runResponse = await fetch(
        'https://api.apify.com/v2/acts/UvcKMPXJ4PMcd8J0y/runs',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
          },
          body: JSON.stringify({
            adPlatform,
            searchInputs: [advertiserId],
            maxPages,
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
          `https://api.apify.com/v2/acts/UvcKMPXJ4PMcd8J0y/runs/${runId}`,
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

      // Get the run details to find the dataset ID
      const runDetailsResponse = await fetch(
        `https://api.apify.com/v2/actor-runs/${runId}`,
        {
          headers: {
            'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
          },
        }
      );

      if (!runDetailsResponse.ok) {
        throw new Error('Failed to fetch run details');
      }

      const runDetails = await runDetailsResponse.json();
      const datasetId = runDetails.data.defaultDatasetId;

      // Fetch the results from the dataset
      const datasetResponse = await fetch(
        `https://api.apify.com/v2/datasets/${datasetId}/items`,
        {
          headers: {
            'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
          },
        }
      );

      if (!datasetResponse.ok) {
        const errorText = await datasetResponse.text();
        throw new Error(`Failed to fetch dataset results: ${errorText}`);
      }

      const datasetItems = await datasetResponse.json();
      
      // Extract and format ads with optimizations
      const formattedAds: any[] = [];
      let advertiserName = '';
      
      // Get current date for filtering
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      for (const ad of datasetItems) {
        if (ad.advertiserName) {
          advertiserName = ad.advertiserName;
        }
        
        // Check if ad ended within last 30 days OR is still active
        let endDate: Date | null = null;
        if (ad.stats?.dateRange?.endDate) {
          endDate = new Date(ad.stats.dateRange.endDate);
        } else if (ad.stats?.dateRange?.end) {
          const endStr = ad.stats.dateRange.end.toString();
          const year = parseInt(endStr.substring(0,4));
          const month = parseInt(endStr.substring(4,6)) - 1; // JS months are 0-indexed
          const day = parseInt(endStr.substring(6,8));
          endDate = new Date(year, month, day);
        }
        
        // Keep ads that ended recently (within 30 days) or are still active (end date in future/today)
        if (endDate && endDate < thirtyDaysAgo) {
          continue; // Skip ads that ended more than 30 days ago
        }
        
        // Apply transformations to reduce output size
        formattedAds.push({
          advertiserId: ad.advertiserId,
          creativeId: ad.creativeId,
          advertiserName: ad.advertiserName,
          adType: ad.adType,
          targeting: extractIncludedTargeting(ad.targeting),
          stats: simplifyStats(ad.stats),
          variationUrls: extractVariationUrls(ad.variations),
        });
      }

      return {
        success: true,
        ads: formattedAds,
        totalCount: formattedAds.length,
        advertiserName,
      };
    } catch (error) {
      console.error('Google ads scraper error:', error);
      return {
        success: false,
        ads: [],
        totalCount: 0,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});