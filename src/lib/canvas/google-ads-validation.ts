/**
 * Google Ads Validation Utilities
 *
 * This module provides validation functions for Google Ads fields
 * ensuring compliance with Google Ads API character limits and format requirements.
 */

import { AD_FIELD_LIMITS, CHARACTER_COUNT_THRESHOLDS } from './google-ads-types';

/**
 * Validation result interface
 */
export interface ValidationResult {
  /** Whether the value passes validation */
  valid: boolean;
  /** Optional error or warning message */
  message?: string;
}

/**
 * Character count status for visual feedback
 */
export type CharacterCountStatus = 'safe' | 'warning' | 'critical' | 'exceeded';

/**
 * Validates headline fields (30 character limit)
 *
 * @param value - The headline text to validate
 * @returns Validation result with status and message
 */
export function validateHeadline(value: string): ValidationResult {
  if (value.length > AD_FIELD_LIMITS.HEADLINE_MAX) {
    return {
      valid: false,
      message: `Headline exceeds ${AD_FIELD_LIMITS.HEADLINE_MAX} characters (${value.length} chars)`,
    };
  }
  return { valid: true };
}

/**
 * Validates description field (90 character limit)
 *
 * @param value - The description text to validate
 * @returns Validation result with status and message
 */
export function validateDescription(value: string): ValidationResult {
  if (value.length > AD_FIELD_LIMITS.DESCRIPTION_MAX) {
    return {
      valid: false,
      message: `Description exceeds ${AD_FIELD_LIMITS.DESCRIPTION_MAX} characters (${value.length} chars)`,
    };
  }
  return { valid: true };
}

/**
 * Validates path fields (15 character limit)
 *
 * @param value - The path segment to validate
 * @returns Validation result with status and message
 */
export function validatePath(value: string): ValidationResult {
  if (value.length > AD_FIELD_LIMITS.PATH_MAX) {
    return {
      valid: false,
      message: `Path exceeds ${AD_FIELD_LIMITS.PATH_MAX} characters (${value.length} chars)`,
    };
  }
  return { valid: true };
}

/**
 * Validates URL format (basic check)
 *
 * @param value - The URL to validate
 * @returns Validation result with status and message
 */
export function validateUrl(value: string): ValidationResult {
  if (!value.trim()) {
    return { valid: true }; // Empty is valid (optional)
  }

  try {
    const url = new URL(value);
    if (!url.protocol.startsWith('http')) {
      return {
        valid: false,
        message: 'URL must start with http:// or https://',
      };
    }
    return { valid: true };
  } catch {
    return {
      valid: false,
      message: 'Invalid URL format',
    };
  }
}

/**
 * Determines the character count status for visual feedback
 *
 * @param currentLength - Current character count
 * @param maxLength - Maximum allowed characters
 * @returns Status indicating which color/warning to show
 */
export function getCharacterCountStatus(
  currentLength: number,
  maxLength: number
): CharacterCountStatus {
  const ratio = currentLength / maxLength;

  if (ratio > 1.0) {
    return 'exceeded';
  } else if (ratio >= CHARACTER_COUNT_THRESHOLDS.CRITICAL) {
    return 'critical';
  } else if (ratio >= CHARACTER_COUNT_THRESHOLDS.WARNING) {
    return 'warning';
  } else {
    return 'safe';
  }
}

/**
 * Gets the CSS class for character counter based on status
 *
 * @param status - Character count status
 * @returns Tailwind CSS classes for the counter
 */
export function getCharacterCountClass(status: CharacterCountStatus): string {
  switch (status) {
    case 'safe':
      return 'text-green-600';
    case 'warning':
      return 'text-orange-500';
    case 'critical':
      return 'text-amber-600';
    case 'exceeded':
      return 'text-red-600 font-semibold';
    default:
      return 'text-gray-500';
  }
}

/**
 * Truncates a string with ellipsis for preview display
 *
 * @param value - The string to truncate
 * @param maxLength - Maximum length before truncation
 * @returns Truncated string with ellipsis if needed
 */
export function truncateWithEllipsis(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return value.slice(0, maxLength - 3) + '...';
}

/**
 * Formats a display URL with domain and path segments
 *
 * @param finalUrl - The final destination URL
 * @param path1 - First path segment
 * @param path2 - Second path segment
 * @returns Formatted display URL string
 */
export function formatDisplayUrl(
  finalUrl: string,
  path1?: string,
  path2?: string
): string {
  try {
    const url = new URL(finalUrl);
    let displayUrl = url.hostname.replace(/^www\./, '');

    const pathSegments: string[] = [];
    if (path1?.trim()) pathSegments.push(path1.trim());
    if (path2?.trim()) pathSegments.push(path2.trim());

    if (pathSegments.length > 0) {
      displayUrl += '/' + pathSegments.join('/');
    }

    return displayUrl;
  } catch {
    // If URL is invalid, show placeholder with paths
    let displayUrl = 'example.com';
    const pathSegments: string[] = [];
    if (path1?.trim()) pathSegments.push(path1.trim());
    if (path2?.trim()) pathSegments.push(path2.trim());

    if (pathSegments.length > 0) {
      displayUrl += '/' + pathSegments.join('/');
    }

    return displayUrl;
  }
}

/**
 * Extracts domain from URL for display purposes
 *
 * @param url - The URL to extract domain from
 * @returns Domain name without www prefix
 */
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace(/^www\./, '');
  } catch {
    return 'example.com';
  }
}
