/**
 * DataForSEO Find Competitors Tool for Mastra Agent
 *
 * This tool integrates with DataForSEO's Google Ads Advertisers API to discover
 * competitors running Google Ads campaigns based on keywords and location.
 *
 * API Reference: https://dataforseo.com/apis/serp-api/google/ads-advertisers/live/advanced
 *
 * Features:
 * - Search for advertisers by keyword
 * - Support three location parameter types (mutually exclusive):
 *   - location_name: Full location name (e.g., "London,England,United Kingdom")
 *   - location_code: Numeric location code (e.g., 2840 for United States)
 *   - location_coordinate: GPS coordinates (e.g., "52.6178549,-155.352142")
 * - Returns advertiser IDs, verified status, and approximate ad counts
 * - Handles different advertiser types: ads_advertiser, ads_domain, ads_multi_account_advertiser
 *
 * Rate Limits: 2000 API calls per minute, 1 task per call
 * Cost: $0.002 per request (as of documentation)
 * Success Status Code: 20000
 *
 * @example
 * // Find competitors for a keyword in the United States
 * findCompetitors.execute({
 *   context: {
 *     keyword: 'fashion brand',
 *     location_code: 2840
 *   }
 * });
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

/**
 * Type for DataForSEO API response items
 */
interface DataForSEOItem {
  type: 'ads_multi_account_advertiser' | 'ads_advertiser' | 'ads_domain';
  title?: string;
  advertiser_id?: string;
  domain?: string;
  location?: string;
  verified?: boolean;
  approx_ads_count?: number;
  advertisers?: Array<{
    advertiser_id: string;
    verified: boolean;
  }>;
}

/**
 * Input schema for finding competitors
 *
 * Note: Only ONE location parameter should be provided per request:
 * - location_name OR location_code OR location_coordinate
 * The tool validates this and returns an error if multiple are provided.
 */
const inputSchema = z.object({
  keyword: z.string()
    .max(700)
    .describe('Keyword to search for competitors (max 700 characters). Examples: "fashion brand", "seo tools", "digital marketing"'),

  location_name: z.string()
    .optional()
    .describe('Full location name. Examples: "London,England,United Kingdom", "New York,New York,United States"'),

  location_code: z.number()
    .int()
    .optional()
    .describe('Numeric location code. Examples: 2840 for United States, 2826 for United Kingdom'),

  location_coordinate: z.string()
    .optional()
    .describe('GPS coordinates in format "latitude,longitude". Example: "52.6178549,-155.352142"'),

  priority: z.number()
    .int()
    .min(1)
    .max(2)
    .optional()
    .describe('Task priority: 1 = normal (default), 2 = high priority'),

  tag: z.string()
    .max(255)
    .optional()
    .describe('User-defined task identifier for tracking (max 255 characters)'),
});

/**
 * Output schema for competitor search results
 */
const outputSchema = z.object({
  success: z.boolean()
    .describe('Whether the API call succeeded'),

  data: z.object({
    keyword: z.string()
      .describe('The keyword that was searched'),

    location_code: z.number()
      .int()
      .optional()
      .describe('Location code used in the search'),

    language_code: z.string()
      .optional()
      .describe('Language code used (e.g., "en")'),

    items: z.array(
      z.object({
        type: z.enum(['ads_multi_account_advertiser', 'ads_advertiser', 'ads_domain'])
          .describe('Type of advertiser entry'),

        // Fields for ads_advertiser and ads_multi_account_advertiser
        title: z.string()
          .optional()
          .describe('Advertiser name'),

        advertiser_id: z.string()
          .optional()
          .describe('Google Ads advertiser ID'),

        location: z.string()
          .optional()
          .describe('Advertiser location country code'),

        verified: z.boolean()
          .optional()
          .describe('Whether advertiser is verified by Google'),

        approx_ads_count: z.number()
          .int()
          .optional()
          .describe('Approximate number of ads'),

        // Field for ads_domain type
        domain: z.string()
          .optional()
          .describe('Domain name (for ads_domain type)'),

        // Field for ads_multi_account_advertiser
        advertisers: z.array(
          z.object({
            advertiser_id: z.string(),
            verified: z.boolean(),
          })
        )
          .optional()
          .describe('Sub-accounts for multi-account advertisers'),
      })
    )
      .describe('Array of competitor items'),
  })
    .optional(),

  stats: z.object({
    totalAdvertisers: z.number()
      .int()
      .describe('Count of ads_advertiser items'),

    totalDomains: z.number()
      .int()
      .describe('Count of ads_domain items'),

    totalMultiAccounts: z.number()
      .int()
      .describe('Count of ads_multi_account_advertiser items'),
  })
    .optional(),

  error: z.string()
    .optional()
    .describe('Error message if API call failed'),

  cost: z.number()
    .optional()
    .describe('API call cost in USD'),
});

/**
 * DataForSEO Find Competitors Tool
 *
 * Discovers competitors running Google Ads campaigns based on keywords and location.
 * Uses DataForSEO's Google Ads Advertisers API with Basic Authentication.
 */
export const findCompetitors = createTool({
  id: 'find-competitors',
  description: 'Find competitors running Google Ads campaigns based on keywords and location using DataForSEO API. Returns advertiser IDs, verified status, and approximate ad counts.',
  inputSchema,
  outputSchema,
  execute: async ({ context }) => {
    // Step 4: Validate environment variables
    if (!process.env.DATAFORSEO_LOGIN || !process.env.DATAFORSEO_PASSWORD) {
      console.log('DataForSEO credentials not configured');
      return {
        success: false,
        error: 'DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD must be configured in environment variables',
      };
    }

    // Step 5: Validate location parameters (mutually exclusive)
    const { keyword, location_name, location_code, location_coordinate, priority, tag } = context;

    const locationParams = [location_name, location_code, location_coordinate].filter(Boolean);
    if (locationParams.length > 1) {
      console.log('Multiple location parameters provided:', { location_name, location_code, location_coordinate });
      return {
        success: false,
        error: 'Only one location parameter (location_name, location_code, or location_coordinate) can be provided',
      };
    }

    console.log('Location validation passed:', {
      provided: locationParams.length,
      type: location_name ? 'name' : location_code ? 'code' : location_coordinate ? 'coordinate' : 'none'
    });

    // Step 6: Create Basic Authentication credentials
    const credentials = `${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`;
    const encodedCredentials = Buffer.from(credentials).toString('base64');

    // Step 7: Build request payload
    const requestBody = [
      {
        keyword,
        ...(location_name && { location_name }),
        ...(location_code && { location_code }),
        ...(location_coordinate && { location_coordinate }),
        ...(priority && { priority }),
        ...(tag && { tag }),
      }
    ];

    console.log('Request payload prepared:', {
      keyword,
      hasLocationName: !!location_name,
      hasLocationCode: !!location_code,
      hasLocationCoordinate: !!location_coordinate,
      priority: priority || 1,
    });

    try {
      // Step 8: Make API call with error handling
      console.log('Calling DataForSEO API for keyword:', keyword);

      const response = await fetch('https://api.dataforseo.com/v3/serp/google/ads_advertisers/live/advanced', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${encodedCredentials}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`DataForSEO API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();

      // Validate response status code
      if (result.status_code !== 20000) {
        throw new Error(`DataForSEO API returned error status: ${result.status_code} - ${result.status_message || 'Unknown error'}`);
      }

      // Step 9: Parse and transform response data
      const taskResult = result.tasks?.[0]?.result?.[0];

      if (!taskResult) {
        console.log('No results found in API response');
        return {
          success: true,
          data: {
            keyword,
            items: [],
          },
          stats: {
            totalAdvertisers: 0,
            totalDomains: 0,
            totalMultiAccounts: 0,
          },
        };
      }

      const items: DataForSEOItem[] = taskResult.items || [];

      // Transform items to match output schema
      const transformedItems = items.map((item) => ({
        type: item.type,
        ...(item.title && { title: item.title }),
        ...(item.advertiser_id && { advertiser_id: item.advertiser_id }),
        ...(item.domain && { domain: item.domain }),
        ...(item.location && { location: item.location }),
        ...(typeof item.verified === 'boolean' && { verified: item.verified }),
        ...(typeof item.approx_ads_count === 'number' && { approx_ads_count: item.approx_ads_count }),
        ...(item.advertisers && { advertisers: item.advertisers }),
      }));

      // Calculate statistics
      const stats = {
        totalAdvertisers: items.filter((item) => item.type === 'ads_advertiser').length,
        totalDomains: items.filter((item) => item.type === 'ads_domain').length,
        totalMultiAccounts: items.filter((item) => item.type === 'ads_multi_account_advertiser').length,
      };

      console.log(`Successfully extracted ${items.length} competitor items:`, stats);

      // Step 10: Return structured response
      return {
        success: true,
        data: {
          keyword: taskResult.keyword,
          ...(taskResult.location_code && { location_code: taskResult.location_code }),
          ...(taskResult.language_code && { language_code: taskResult.language_code }),
          items: transformedItems,
        },
        stats,
        ...(result.cost && { cost: result.cost }),
      };
    } catch (error) {
      console.error('DataForSEO API call failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  },
});
