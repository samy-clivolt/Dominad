/**
 * Google Ads API Type Definitions
 *
 * This module defines TypeScript types that align with the google-ads-api v17
 * expanded_text_ad resource format. These types provide a production-ready
 * structure for future Google Ads API integration.
 *
 * @see https://developers.google.com/google-ads/api/reference/rpc/v17/ExpandedTextAdInfo
 */

/**
 * Ad type enumeration matching google-ads-api AdType enum
 */
export enum AdType {
  EXPANDED_TEXT_AD = "EXPANDED_TEXT_AD",
  RESPONSIVE_SEARCH_AD = "RESPONSIVE_SEARCH_AD",
  // Additional ad types can be added as needed
}

/**
 * Expanded Text Ad structure following google-ads-api format
 *
 * Character limits are enforced by Google Ads API:
 * - headline_part1: 30 characters maximum
 * - headline_part2: 30 characters maximum
 * - description: 90 characters maximum
 * - path1: 15 characters maximum
 * - path2: 15 characters maximum
 */
export interface ExpandedTextAd {
  /** First part of the headline (max 30 characters) */
  headline_part1: string;

  /** Second part of the headline (max 30 characters) */
  headline_part2: string;

  /** Ad description text (max 90 characters) */
  description: string;

  /** First display path segment shown in green URL (max 15 characters, optional) */
  path1?: string;

  /** Second display path segment shown in green URL (max 15 characters, optional) */
  path2?: string;
}

/**
 * Google Ad Resource matching google-ads-api Ad resource structure
 *
 * This interface represents a complete Google Ads text ad resource
 * ready for API integration.
 */
export interface GoogleAdResource {
  /** Expanded text ad content and formatting */
  expanded_text_ad: ExpandedTextAd;

  /** Array of final destination URLs (landing pages) */
  final_urls: string[];

  /** Ad type identifier */
  type: AdType;
}

/**
 * Character limit constants enforced by Google Ads API
 *
 * These limits are strict requirements from the Google Ads platform
 * and must be enforced in both UI and API handlers.
 */
export const AD_FIELD_LIMITS = {
  /** Maximum characters allowed in headline fields */
  HEADLINE_MAX: 30,

  /** Maximum characters allowed in description field */
  DESCRIPTION_MAX: 90,

  /** Maximum characters allowed in path fields */
  PATH_MAX: 15,
} as const;

/**
 * Character count thresholds for visual feedback
 *
 * These percentages determine when to show warning colors
 * in character counter UI elements.
 */
export const CHARACTER_COUNT_THRESHOLDS = {
  /** Safe zone: 0-80% of limit (green) */
  SAFE: 0.8,

  /** Warning zone: 80-90% of limit (orange) */
  WARNING: 0.9,

  /** Critical zone: 90-100% of limit (amber) */
  CRITICAL: 1.0,
} as const;
