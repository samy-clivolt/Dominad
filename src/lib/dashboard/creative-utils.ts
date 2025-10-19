/**
 * Creative Utilities
 *
 * Helper functions for managing ad creatives and variations
 */

import type { ApifyVariation } from './types';

/**
 * Simple hash function (cyrb53)
 * Generates a 53-bit hash of a string
 * @see https://stackoverflow.com/a/52171480/3618650
 */
function cyrb53(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;

  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const hash = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return hash.toString(36).substring(0, 8); // Return 8-char alphanumeric hash
}

/**
 * Generate stable hash for ad variation content
 * Used to create consistent IDs across scraping runs
 *
 * The hash is based on headline + description, which uniquely identifies a variation
 * within a creative. This ensures the same variation gets the same ID even if
 * the order changes in future scrapes.
 *
 * @param headline - The ad headline text
 * @param description - The ad description text
 * @returns 8-character alphanumeric hash (e.g., "a7f3d2e1")
 */
export function generateVariationHash(headline: string, description: string): string {
  // Handle null/undefined values
  const safeHeadline = headline || '';
  const safeDescription = description || '';

  // Normalize text: trim whitespace, lowercase for consistency
  const normalizedHeadline = safeHeadline.trim().toLowerCase();
  const normalizedDescription = safeDescription.trim().toLowerCase();

  // Combine headline and description for hashing
  const content = `${normalizedHeadline}|||${normalizedDescription}`;

  return cyrb53(content);
}

/**
 * Check if two variations are semantically the same
 * Allows for minor differences (whitespace, punctuation)
 *
 * @param v1 - First variation
 * @param v2 - Second variation
 * @returns true if variations are considered equal
 */
export function areVariationsEqual(v1: ApifyVariation, v2: ApifyVariation): boolean {
  const normalize = (str: string) => str.trim().toLowerCase().replace(/\s+/g, ' ');

  const headline1 = normalize(v1.headline || '');
  const headline2 = normalize(v2.headline || '');
  const desc1 = normalize(v1.description || '');
  const desc2 = normalize(v2.description || '');

  return headline1 === headline2 && desc1 === desc2;
}

/**
 * Generate a composite variation ID
 * Format: ${creativeId}-${hash}
 *
 * @param creativeId - The Apify creative ID
 * @param headline - The ad headline text
 * @param description - The ad description text
 * @returns Composite ID (e.g., "CR123456789-a7f3d2e1")
 */
export function generateVariationId(
  creativeId: string,
  headline: string,
  description: string
): string {
  const hash = generateVariationHash(headline, description);
  return `${creativeId}-${hash}`;
}
