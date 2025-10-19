/**
 * Dashboard Utility Functions
 *
 * Utility functions for domain normalization, validation, and formatting
 * used throughout the dashboard application.
 */

import type { Ad, AdPlatform, AnalysisTaskStatus, TrendDirection, Competitor } from './types';
import { logger, sanitizeBody } from '@/lib/logger';
import type { CompetitorContext, FormContext } from '@/lib/logger/types';

/**
 * Normalizes a URL to a clean domain format.
 * Strips protocol (https://, http://), www prefix, and trailing slashes.
 *
 * @param url - The URL or domain to normalize
 * @returns The normalized domain (e.g., "example.com")
 *
 * @example
 * normalizeDomain("https://www.example.com/") // returns "example.com"
 * normalizeDomain("http://example.com") // returns "example.com"
 * normalizeDomain("www.example.com") // returns "example.com"
 * normalizeDomain("example.com") // returns "example.com"
 */
export function normalizeDomain(url: string): string {
  if (!url) return "";

  let domain = url.trim();

  // Remove protocol (https:// or http://)
  domain = domain.replace(/^https?:\/\//, "");

  // Remove www. prefix
  domain = domain.replace(/^www\./, "");

  // Remove trailing slashes and paths
  domain = domain.split("/")[0];

  // Remove query parameters and fragments
  domain = domain.split("?")[0].split("#")[0];

  return domain.toLowerCase();
}

/**
 * Formats a domain for display purposes.
 * Ensures the domain looks clean and presentable.
 *
 * @param domain - The normalized domain to format
 * @returns The formatted domain for display
 *
 * @example
 * formatDomainForDisplay("example.com") // returns "example.com"
 * formatDomainForDisplay("EXAMPLE.COM") // returns "example.com"
 */
export function formatDomainForDisplay(domain: string): string {
  if (!domain) return "";
  return domain.toLowerCase().trim();
}

/**
 * Validates if a string is a valid domain format.
 * Checks for basic domain structure without protocol.
 *
 * @param domain - The domain string to validate
 * @returns True if the domain is valid, false otherwise
 *
 * @example
 * validateDomain("example.com") // returns true
 * validateDomain("subdomain.example.com") // returns true
 * validateDomain("invalid") // returns false
 * validateDomain("") // returns false
 */
export function validateDomain(domain: string): boolean {
  if (!domain || domain.trim().length === 0) {
    return false;
  }

  // Basic domain validation regex
  // Matches patterns like: example.com, subdomain.example.com, example.co.uk
  const domainRegex =
    /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i;

  const normalizedDomain = normalizeDomain(domain);
  return domainRegex.test(normalizedDomain);
}

/**
 * Converts a domain back to a full HTTPS URL for external use.
 *
 * @param domain - The normalized domain
 * @returns The full HTTPS URL
 *
 * @example
 * domainToUrl("example.com") // returns "https://example.com"
 */
export function domainToUrl(domain: string): string {
  if (!domain) return "";
  const normalizedDomain = normalizeDomain(domain);
  return `https://${normalizedDomain}`;
}

/**
 * Validates Google Advertiser ID format.
 * Accepts two formats:
 * - "AR-" followed by 10 digits (e.g., AR-1234567890)
 * - "AR" followed by 20 digits (e.g., AR07273534039263281153)
 *
 * @param advertiserId - The Google Advertiser ID to validate
 * @returns True if valid, false otherwise
 *
 * @example
 * validateGoogleAdvertiserId("AR-1234567890") // returns true
 * validateGoogleAdvertiserId("AR07273534039263281153") // returns true
 * validateGoogleAdvertiserId("AR-123456789") // returns false (9 digits)
 * validateGoogleAdvertiserId("1234567890") // returns false (no AR prefix)
 */
export function validateGoogleAdvertiserId(advertiserId: string): boolean {
  if (!advertiserId) return false;
  // Accept either AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)
  const adIdRegex = /^AR(-\d{10}|\d{20})$/;
  return adIdRegex.test(advertiserId);
}

/**
 * Formats an array of country codes to display labels.
 *
 * @param countryCodes - Array of ISO country codes
 * @param countryOptions - Array of country options with code and label
 * @returns Array of country labels
 */
export function formatCountryLabels(
  countryCodes: string[],
  countryOptions: { code: string; label: string }[]
): string[] {
  return countryCodes
    .map((code) => {
      const country = countryOptions.find((c) => c.code === code);
      return country?.label || code;
    })
    .filter(Boolean);
}

/**
 * Formats an array of language codes to display labels.
 *
 * @param languageCodes - Array of ISO language codes
 * @param languageOptions - Array of language options with code and label
 * @returns Array of language labels
 */
export function formatLanguageLabels(
  languageCodes: string[],
  languageOptions: { code: string; label: string }[]
): string[] {
  return languageCodes
    .map((code) => {
      const language = languageOptions.find((l) => l.code === code);
      return language?.label || code;
    })
    .filter(Boolean);
}

/**
 * Formats a date as a relative time string (e.g., "2 days ago", "3 weeks ago")
 *
 * @param date - ISO date string
 * @returns Relative date string
 */
export function formatRelativeDate(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);

  if (diffSecs < 60) {
    return 'just now';
  } else if (diffMins < 60) {
    return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  } else if (diffWeeks < 4) {
    return `${diffWeeks} ${diffWeeks === 1 ? 'week' : 'weeks'} ago`;
  } else if (diffMonths < 12) {
    return `${diffMonths} ${diffMonths === 1 ? 'month' : 'months'} ago`;
  } else {
    return `${diffYears} ${diffYears === 1 ? 'year' : 'years'} ago`;
  }
}

/**
 * Maps a status string to a color variant for Badge component
 *
 * @param status - Status string (e.g., 'Active', 'completed', 'pending')
 * @returns Tailwind color class string
 */
export function getStatusColor(status: string): string {
  const statusLower = status.toLowerCase();

  // Competitor status colors
  if (statusLower === 'active') return 'bg-green-100 text-green-800 hover:bg-green-200';
  if (statusLower === 'inactive') return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
  if (statusLower === 'monitoring') return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200';

  // Ad status colors
  if (statusLower === 'paused') return 'bg-orange-100 text-orange-800 hover:bg-orange-200';
  if (statusLower === 'removed') return 'bg-red-100 text-red-800 hover:bg-red-200';

  // Task status colors
  if (statusLower === 'running') return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
  if (statusLower === 'completed') return 'bg-green-100 text-green-800 hover:bg-green-200';
  if (statusLower === 'pending') return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
  if (statusLower === 'failed') return 'bg-red-100 text-red-800 hover:bg-red-200';

  // Default
  return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
}

/**
 * Calculates the percentage change and trend direction between two values
 *
 * @param current - Current value
 * @param previous - Previous value
 * @returns Object with percentage change and trend direction
 */
export function calculateMetricTrend(
  current: number,
  previous: number
): { percentage: number; direction: TrendDirection } {
  if (previous === 0) {
    return { percentage: current > 0 ? 100 : 0, direction: current > 0 ? 'up' : 'stable' };
  }

  const percentage = Math.round(((current - previous) / previous) * 100);

  let direction: TrendDirection = 'stable';
  if (percentage > 5) {
    direction = 'up';
  } else if (percentage < -5) {
    direction = 'down';
  }

  return { percentage: Math.abs(percentage), direction };
}

/**
 * Filters ads by date range
 *
 * @param ads - Array of ads to filter
 * @param startDate - Start date (ISO string) or null
 * @param endDate - End date (ISO string) or null
 * @returns Filtered array of ads
 */
export function filterAdsByDateRange(
  ads: Ad[],
  startDate: string | null,
  endDate: string | null
): Ad[] {
  return ads.filter((ad) => {
    const adDate = new Date(ad.detectedDate);

    if (startDate && adDate < new Date(startDate)) {
      return false;
    }

    if (endDate && adDate > new Date(endDate)) {
      return false;
    }

    return true;
  });
}

/**
 * Groups ads by platform
 *
 * @param ads - Array of ads to group
 * @returns Record mapping platform to ads array
 */
export function groupAdsByPlatform(ads: Ad[]): Record<AdPlatform, Ad[]> {
  const grouped: Record<string, Ad[]> = {
    'Google Search': [],
    'Google Display': [],
    'YouTube': [],
    'Facebook': [],
    'Instagram': [],
    'LinkedIn': [],
  };

  ads.forEach((ad) => {
    if (grouped[ad.platform]) {
      grouped[ad.platform].push(ad);
    }
  });

  return grouped as Record<AdPlatform, Ad[]>;
}

/**
 * Returns the appropriate lucide-react icon name for a task status
 *
 * @param status - Task status
 * @returns Icon name string
 */
export function getTaskStatusIcon(status: AnalysisTaskStatus): string {
  switch (status) {
    case 'pending':
      return 'Clock';
    case 'running':
      return 'Loader2';
    case 'completed':
      return 'CheckCircle2';
    case 'failed':
      return 'XCircle';
    default:
      return 'Circle';
  }
}

/**
 * Formats a date for the Last Analysis column.
 * Returns "Never" if date is null/undefined.
 * Returns relative time for recent dates (last 7 days).
 * Returns absolute date for older dates.
 *
 * @param date - Optional ISO date string
 * @returns Formatted date string
 *
 * @example
 * formatAnalysisDate("2025-10-07T08:20:00Z") // returns "2 hours ago" (if current)
 * formatAnalysisDate("2025-09-15T11:00:00Z") // returns "Sep 15, 2025"
 * formatAnalysisDate(undefined) // returns "Never"
 */
export function formatAnalysisDate(date?: string): string {
  if (!date) {
    return 'Never';
  }

  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  // For dates within the last 7 days, use relative time
  if (diffDays < 7) {
    return formatRelativeDate(date);
  }

  // For older dates, use absolute date format
  return then.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Logging Utility Functions
 */

/**
 * Logs a competitor operation with structured context
 *
 * @param operation - Type of operation being performed
 * @param competitor - Competitor data (sanitized automatically)
 * @param context - Additional context to include in the log
 * @param level - Log level (defaults to 'info')
 *
 * @example
 * logCompetitorOperation('create', newCompetitor, { correlationId: 'req_123' });
 * logCompetitorOperation('update', competitor, { correlationId: 'req_123', changedFields: ['name', 'status'] }, 'debug');
 */
export function logCompetitorOperation(
  operation: 'create' | 'read' | 'update' | 'delete' | 'toggle_monitoring',
  competitor: Partial<Competitor>,
  context?: Partial<CompetitorContext>,
  level: 'debug' | 'info' | 'warn' = 'info'
): void {
  const logContext: CompetitorContext = {
    ...context,
    competitorId: competitor.id,
    competitorName: competitor.name,
    operation,
  };

  // Sanitize competitor data
  const sanitizedCompetitor = sanitizeBody(competitor);

  const message = `Competitor ${operation} operation`;

  switch (level) {
    case 'debug':
      logger.debug(message, { ...logContext, competitor: sanitizedCompetitor });
      break;
    case 'info':
      logger.info(message, { ...logContext, competitor: sanitizedCompetitor });
      break;
    case 'warn':
      logger.warn(message, { ...logContext, competitor: sanitizedCompetitor });
      break;
  }
}

/**
 * Logs a form interaction with structured context
 *
 * @param formName - Name of the form
 * @param formMode - Mode of the form (create or edit)
 * @param formAction - Action being performed
 * @param context - Additional context to include in the log
 *
 * @example
 * logFormInteraction('CompetitorForm', 'create', 'open', { correlationId: 'req_123' });
 * logFormInteraction('CompetitorForm', 'edit', 'submit', { correlationId: 'req_123', competitorId: '1' });
 */
export function logFormInteraction(
  formName: string,
  formMode: 'create' | 'edit',
  formAction: 'open' | 'submit' | 'close' | 'validate',
  context?: Partial<FormContext>
): void {
  const logContext: FormContext = {
    ...context,
    formName,
    formMode,
    formAction,
  };

  const message = `Form ${formAction}: ${formName} (${formMode} mode)`;

  if (formAction === 'open' || formAction === 'submit') {
    logger.info(message, logContext);
  } else {
    logger.debug(message, logContext);
  }
}

/**
 * Logs user interaction with dashboard components
 *
 * @param componentName - Name of the component
 * @param action - Action performed
 * @param context - Additional context
 *
 * @example
 * logUserInteraction('CompetitorsTable', 'filter-applied', { correlationId: 'req_123', filter: 'Active' });
 * logUserInteraction('AdCard', 'clicked', { correlationId: 'req_123', adId: 'ad-1' });
 */
export function logUserInteraction(
  componentName: string,
  action: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context?: Record<string, any>
): void {
  logger.info(`User interaction: ${componentName} - ${action}`, {
    ...context,
    componentName,
    action,
  });
}

/**
 * Calculates the activity length (in days) between first seen and last seen dates
 *
 * @param firstSeenDate - ISO date string when ad was first seen
 * @param lastSeenDate - ISO date string when ad was last seen
 * @returns Formatted string describing activity length
 *
 * @example
 * calculateActivityLength("2025-09-01", "2025-10-10") // returns "39 days"
 * calculateActivityLength("2025-10-10", "2025-10-10") // returns "New"
 * calculateActivityLength("", "") // returns "Unknown"
 */
export function calculateActivityLength(firstSeenDate: string, lastSeenDate: string): string {
  if (!firstSeenDate || !lastSeenDate) {
    return 'Unknown';
  }

  const firstDate = new Date(firstSeenDate);
  const lastDate = new Date(lastSeenDate);
  const diffMs = lastDate.getTime() - firstDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'New';
  } else if (diffDays === 1) {
    return '1 day';
  } else {
    return `${diffDays} days`;
  }
}

/**
 * Returns the appropriate platform icon name for a given platform
 *
 * @param platform - Platform name
 * @returns Icon name as string to be used with lucide-react
 */
export function getPlatformIconName(platform: string): string {
  switch (platform) {
    case 'Google Search':
      return 'Globe';
    case 'Google Display':
      return 'Monitor';
    case 'YouTube':
      return 'Youtube';
    case 'Facebook':
      return 'Facebook';
    case 'Instagram':
      return 'Instagram';
    case 'LinkedIn':
      return 'Linkedin';
    default:
      return 'Globe';
  }
}

/**
 * Returns the appropriate Lucide icon component for a given platform
 * Note: This function is deprecated. Use getPlatformIconName() instead
 * and import icons directly in components.
 *
 * @deprecated Use getPlatformIconName() and import icons directly
 * @param platform - Platform name
 * @returns Lucide icon component
 */
export function getPlatformIcon(platform: string): React.ComponentType<{ className?: string }> {
  // This function is kept for backward compatibility
  // Components should import icons directly and use getPlatformIconName()
  console.warn('getPlatformIcon is deprecated, use getPlatformIconName instead');
  void platform; // Use the parameter to avoid lint error

  // Returning a default component that components should override
  // by importing icons directly
  return (() => null) as React.ComponentType<{ className?: string }>;
}

/**
 * Formats a number with K/M/B suffixes for compact display
 *
 * @param num - Number to format
 * @returns Formatted string (e.g., "1.2K", "5M", "750", "1.5B")
 *
 * @example
 * formatNumber(750) // returns "750"
 * formatNumber(1200) // returns "1.2K"
 * formatNumber(1500000) // returns "1.5M"
 * formatNumber(1000) // returns "1K"
 * formatNumber(1500000000) // returns "1.5B"
 * formatNumber(1000000000) // returns "1B"
 */
export function formatNumber(num: number): string {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
}

/**
 * Formats an impression range from lower and upper bounds
 *
 * @param lowerBound - Lower bound of impressions (optional)
 * @param upperBound - Upper bound of impressions (optional)
 * @returns Formatted impression range string
 *
 * @example
 * formatImpressionRange(1000, 5000) // returns "1K-5K"
 * formatImpressionRange(1200, 1200) // returns "1.2K"
 * formatImpressionRange(undefined, undefined) // returns "No data"
 * formatImpressionRange(750, 1500) // returns "750-1.5K"
 */
export function formatImpressionRange(lowerBound?: number, upperBound?: number): string {
  if (lowerBound === undefined || upperBound === undefined) {
    return 'No data';
  }

  const formattedLower = formatNumber(lowerBound);
  const formattedUpper = formatNumber(upperBound);

  // If bounds are equal, return single value
  if (lowerBound === upperBound) {
    return formattedLower;
  }

  return `${formattedLower}-${formattedUpper}`;
}

/**
 * ========================================
 * NORMALIZED SCHEMA UTILITY FUNCTIONS
 * ========================================
 * Helper functions for working with the normalized schema
 * (ad_creatives, ad_variations, ad_region_stats)
 */

/**
 * Gets the count of variations for an ad
 *
 * @param ad - Ad object
 * @returns Number of variations
 *
 * @example
 * getVariationsCount(ad) // returns 3
 */
export function getVariationsCount(ad: Ad): number {
  return ad.variations?.length || 0;
}

/**
 * Gets the count of unique regions where the ad is shown
 *
 * @param ad - Ad object
 * @returns Number of unique regions
 *
 * @example
 * getRegionsCount(ad) // returns 5
 */
export function getRegionsCount(ad: Ad): number {
  return ad.regions?.length || 0;
}

/**
 * Gets the most recent variation based on lastSeenDate
 * This is useful for displaying the most current ad copy
 *
 * @param ad - Ad object
 * @returns Latest variation or undefined
 *
 * @example
 * const latest = getLatestVariation(ad);
 * console.log(latest?.headline); // "New Headline"
 */
export function getLatestVariation(ad: Ad) {
  if (!ad.variations || ad.variations.length === 0) {
    return undefined;
  }

  // For now, return the first variation since they're not sorted by date
  // In the future, we could sort by lastSeenDate if that field is available
  return ad.variations[0];
}

/**
 * Aggregates impression statistics across all regions
 *
 * @param regionStats - Array of region statistics
 * @returns Object with aggregated lower and upper bounds
 *
 * @example
 * const stats = aggregateRegionStats(ad.regionStats);
 * console.log(stats); // { totalLower: 5000, totalUpper: 10000 }
 */
export function aggregateRegionStats(
  regionStats?: Array<{
    impressions?: { lowerBound: number; upperBound: number };
  }>
): { totalLower: number; totalUpper: number } {
  if (!regionStats || regionStats.length === 0) {
    return { totalLower: 0, totalUpper: 0 };
  }

  let totalLower = 0;
  let totalUpper = 0;

  for (const stat of regionStats) {
    if (stat.impressions) {
      totalLower += stat.impressions.lowerBound;
      totalUpper += stat.impressions.upperBound;
    }
  }

  return { totalLower, totalUpper };
}

/**
 * Gets all unique headlines across all variations
 * Useful for analyzing ad copy diversity
 *
 * @param ad - Ad object
 * @returns Array of unique headlines
 *
 * @example
 * const headlines = getAllHeadlines(ad);
 * console.log(headlines); // ["Headline 1", "Headline 2", "Headline 3"]
 */
export function getAllHeadlines(ad: Ad): string[] {
  if (!ad.variations || ad.variations.length === 0) {
    return [];
  }

  return Array.from(new Set(ad.variations.map((v) => v.headline).filter((h): h is string => h !== undefined)));
}

/**
 * Gets all unique descriptions across all variations
 * Useful for analyzing ad messaging diversity
 *
 * @param ad - Ad object
 * @returns Array of unique descriptions
 *
 * @example
 * const descriptions = getAllDescriptions(ad);
 * console.log(descriptions); // ["Description 1", "Description 2"]
 */
export function getAllDescriptions(ad: Ad): string[] {
  if (!ad.variations || ad.variations.length === 0) {
    return [];
  }

  return Array.from(new Set(ad.variations.map((v) => v.description || v.body).filter((d): d is string => d !== undefined)));
}
