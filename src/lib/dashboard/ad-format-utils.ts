/**
 * Ad Format Utilities
 * Helper functions for handling multiple ad formats in Google Ads scraping
 */

/**
 * Supported ad formats in Google Ads
 */
export const AD_FORMATS = {
  TEXT: 'TEXT',
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
} as const;

export type AdFormat = keyof typeof AD_FORMATS;

/**
 * Mapping of ad formats to their respective Google Ads platforms
 * Note: Each format corresponds to a specific platform in Google Ads
 */
export const FORMAT_TO_PLATFORM: Record<AdFormat, string> = {
  TEXT: 'SEARCH',   // Text ads appear on Google Search
  IMAGE: 'DISPLAY', // Image ads appear on Display Network
  VIDEO: 'YOUTUBE', // Video ads appear on YouTube
};

/**
 * Display names for platforms (used in UI)
 */
export const PLATFORM_DISPLAY_NAMES: Record<AdFormat, string> = {
  TEXT: 'Google Search',
  IMAGE: 'Display',
  VIDEO: 'YouTube',
};

/**
 * Default ad formats when none specified
 */
export const DEFAULT_AD_FORMATS: AdFormat[] = ['TEXT'];

/**
 * Maximum results limit for ad scraping
 */
export const MAX_RESULTS_LIMIT = 30;
export const DEFAULT_RESULTS_LIMIT = 10;

/**
 * Builds the Apify scraper URL with appropriate format parameters
 *
 * @param formats - Array of ad formats to scrape (TEXT, IMAGE, VIDEO)
 * @param region - Target region/country code
 * @param startDate - Optional start date for date range
 * @param endDate - Optional end date for date range
 * @returns Formatted URL string for Apify Google Ads scraper
 *
 * @example
 * // Single format
 * buildApifyUrl(['TEXT'], 'US')
 * // Returns: "https://...&format=TEXT"
 *
 * @example
 * // Multiple formats (single API request with repeated params)
 * buildApifyUrl(['TEXT', 'IMAGE', 'VIDEO'], 'US')
 * // Returns: "https://...&format=TEXT&format=IMAGE&format=VIDEO"
 *
 * @example
 * // No formats (returns all ad types)
 * buildApifyUrl([], 'US')
 * // Returns: "https://..." (no format param = all formats)
 */
export function buildApifyUrl(
  formats: AdFormat[],
  region: string,
  startDate?: string,
  endDate?: string
): string {
  const baseUrl = 'https://transparencyreport.google.com/political-ads/advertiser/';
  const params = new URLSearchParams();

  // Add region parameter
  params.append('region', region);

  // Add date range if provided
  if (startDate) {
    params.append('start', startDate);
  }
  if (endDate) {
    params.append('end', endDate);
  }

  // Build URL with format parameters
  let url = `${baseUrl}?${params.toString()}`;

  // Add format parameters
  // Empty array = no format params (gets all formats)
  // Multiple formats = repeated parameters (&format=TEXT&format=IMAGE)
  if (formats.length > 0) {
    const formatParams = formats.map(format => `format=${format}`).join('&');
    url += `&${formatParams}`;
  }

  return url;
}

/**
 * Validates that at least one ad format is selected
 * @param formats - Array of selected formats
 * @returns True if valid, false otherwise
 */
export function validateFormats(formats: AdFormat[]): boolean {
  return formats.length > 0;
}

/**
 * Estimates the latency for scraping based on selected formats
 * @param formats - Array of selected formats
 * @returns Estimated latency in seconds
 */
export function estimateLatency(formats: AdFormat[]): number {
  // Base latency
  const baseLatency = 5;

  // Additional latency per format
  const perFormatLatency = 3;

  // No formats = all formats (highest latency)
  if (formats.length === 0) {
    return baseLatency + (perFormatLatency * 3);
  }

  return baseLatency + (perFormatLatency * formats.length);
}

/**
 * Gets the display name for an ad format
 * @param format - The ad format
 * @returns Human-readable display name
 */
export function getFormatDisplayName(format: AdFormat): string {
  const displayNames: Record<AdFormat, string> = {
    TEXT: 'Text Ads',
    IMAGE: 'Image Ads',
    VIDEO: 'Video Ads',
  };
  return displayNames[format] || format;
}

/**
 * Determines if an ad format should show view counts
 * @param format - The ad format
 * @returns True if view counts should be shown
 */
export function shouldShowViewCount(format: AdFormat): boolean {
  // Only video ads have meaningful view counts from YouTube
  return format === 'VIDEO';
}

/**
 * Gets the appropriate icon for an ad format
 * @param format - The ad format
 * @returns Icon name or component identifier
 */
export function getFormatIcon(format: AdFormat): string {
  const icons: Record<AdFormat, string> = {
    TEXT: 'text-fields',
    IMAGE: 'image',
    VIDEO: 'play-circle',
  };
  return icons[format] || 'ads-click';
}