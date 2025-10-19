import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// Simplified schemas - only essential fields
const simplifiedAdSchema = z.object({
  adArchiveId: z.string(),
  pageId: z.string(),
  pageName: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isActive: z.boolean(),
  platforms: z.array(z.string()).optional(),
  // Core ad content
  body: z.string().optional(),
  headline: z.string().optional(),
  description: z.string().optional(),
  ctaText: z.string().optional(),
  ctaType: z.string().optional(),
  linkUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  displayFormat: z.string().optional(),
});

export const facebookAdsScraper = createTool({
  id: 'facebook-ads-scraper',
  description: 'Scrapes Facebook ads from a competitor Facebook page using Apify',
  inputSchema: z.object({
    pageUrl: z.string().describe('Facebook page URL (e.g., https://www.facebook.com/indyfr)'),
    scrollCount: z.number().default(1).describe('Number of scrolls to perform (each scroll returns ~30 ads)'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    ads: z.array(simplifiedAdSchema),
    totalCount: z.number(),
    pageName: z.string().optional(),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { pageUrl, scrollCount } = context;
    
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
        'https://api.apify.com/v2/acts/JJghSZmShuco4j9gJ/runs',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.APIFY_TOKEN}`,
          },
          body: JSON.stringify({
            activeStatus: 'active',
            isDetailsPerAd: true,
            onlyTotal: false,
            resultsLimit: scrollCount * 30,
            startUrls: [
              {
                url: pageUrl,
                method: 'GET',
              },
            ],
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
          `https://api.apify.com/v2/acts/JJghSZmShuco4j9gJ/runs/${runId}`,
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
      
      // Extract ads from the results
      // The dataset items structure depends on the actor output
      // It could be a direct array of results or wrapped in objects
      let allAds: any[] = [];
      let pageName = '';

      // Check if datasetItems is directly an array of ads
      if (Array.isArray(datasetItems) && datasetItems.length > 0) {
        // Check the structure of the first item
        const firstItem = datasetItems[0];
        
        if (firstItem.results && Array.isArray(firstItem.results)) {
          // Items are wrapped with results property
          for (const item of datasetItems) {
            if (item.results && Array.isArray(item.results)) {
              allAds.push(...item.results);
            }
            if (item.pageInfo?.page?.name) {
              pageName = item.pageInfo.page.name;
            } else if (item.pageInfo?.pageInfo?.pageName) {
              pageName = item.pageInfo.pageInfo.pageName;
            }
          }
        } else if (firstItem.adArchiveId || firstItem.adArchiveID) {
          // Items are directly ads
          allAds = datasetItems;
          // Try to extract page name from the first ad
          if (datasetItems[0].pageName) {
            pageName = datasetItems[0].pageName;
          }
        } else {
          // Unknown structure, log for debugging
          console.log('Unexpected dataset structure:', JSON.stringify(firstItem, null, 2).slice(0, 500));
        }
      }

      console.log(`Found ${allAds.length} total ads from dataset`);

      // Filter and format active ads - ONLY ESSENTIAL DATA
      const activeAds = allAds
        .filter(ad => {
          // Log the ad structure for debugging
          if (allAds.length > 0 && allAds.indexOf(ad) === 0) {
            console.log('Sample ad structure (first 300 chars):', JSON.stringify(ad, null, 2).slice(0, 300));
          }
          return ad.isActive === true;
        })
        .map(ad => {
          // Extract essential information only
          const simplified: any = {
            adArchiveId: ad.adArchiveId || ad.adArchiveID,
            pageId: ad.pageId || ad.pageID,
            pageName: ad.pageName || pageName,
            startDate: ad.startDateFormatted || (ad.startDate ? new Date(ad.startDate * 1000).toISOString() : undefined),
            endDate: ad.endDateFormatted || (ad.endDate ? new Date(ad.endDate * 1000).toISOString() : undefined),
            isActive: ad.isActive,
            platforms: ad.publisherPlatform || [],
            displayFormat: ad.snapshot?.displayFormat,
          };

          // Extract main ad content
          if (ad.snapshot) {
            // Get body text
            if (ad.snapshot.body?.text) {
              simplified.body = ad.snapshot.body.text;
            }
            
            // Get headline/title
            if (ad.snapshot.title) {
              simplified.headline = ad.snapshot.title;
            }
            
            // Get description
            if (ad.snapshot.linkDescription) {
              simplified.description = ad.snapshot.linkDescription;
            }
            
            // Get CTA
            if (ad.snapshot.ctaText) {
              simplified.ctaText = ad.snapshot.ctaText;
              simplified.ctaType = ad.snapshot.ctaType;
            }
            
            // Get link
            if (ad.snapshot.linkUrl) {
              simplified.linkUrl = ad.snapshot.linkUrl;
            }
            
            // Get first image from cards or images
            if (ad.snapshot.cards && ad.snapshot.cards.length > 0) {
              const firstCard = ad.snapshot.cards[0];
              simplified.imageUrl = firstCard.resizedImageUrl || firstCard.originalImageUrl;
              
              // Override with card-specific content if available
              if (firstCard.body) simplified.body = firstCard.body;
              if (firstCard.title) simplified.headline = firstCard.title;
              if (firstCard.linkDescription) simplified.description = firstCard.linkDescription;
              if (firstCard.ctaText) simplified.ctaText = firstCard.ctaText;
              if (firstCard.linkUrl) simplified.linkUrl = firstCard.linkUrl;
              
              // Check for video - prefer SD URL as it's actually downloadable (.mp4)
              if (firstCard.videoSdUrl || firstCard.videoHdUrl) {
                simplified.videoUrl = firstCard.videoSdUrl || firstCard.videoHdUrl;
              }
            } else if (ad.snapshot.images && ad.snapshot.images.length > 0) {
              simplified.imageUrl = ad.snapshot.images[0].resizedImageUrl || ad.snapshot.images[0].originalImageUrl;
            }
            
            // Check for videos at root level - prefer SD URL as it's actually downloadable (.mp4)
            if (ad.snapshot.videos && ad.snapshot.videos.length > 0) {
              simplified.videoUrl = ad.snapshot.videos[0].videoSdUrl || ad.snapshot.videos[0].videoHdUrl;
            }
          }
          
          return simplified;
        });

      console.log(`Filtered to ${activeAds.length} active ads`);

      return {
        success: true,
        ads: activeAds,
        totalCount: activeAds.length,
        pageName: pageName || 'Unknown',
      };
    } catch (error) {
      console.error('Facebook ads scraper error:', error);
      return {
        success: false,
        ads: [],
        totalCount: 0,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});