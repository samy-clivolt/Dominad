/**
 * Utility functions for the image proxy endpoint
 * Handles URL validation and proxy URL generation for CORS-restricted images
 */

/**
 * Validates that a URL is from a trusted domain that we're allowed to proxy
 * Allows tpc.googlesyndication.com for Google Ads and api.apify.com for Apify preview images
 */
export function isValidApifyImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') {
    return false;
  }

  try {
    const parsedUrl = new URL(url);

    // Only allow HTTPS protocol
    if (parsedUrl.protocol !== 'https:') {
      return false;
    }

    // Only allow specific trusted domains
    const allowedDomains = [
      'tpc.googlesyndication.com',
      'api.apify.com'
    ];

    // Also allow Google encrypted-tbn domains (encrypted-tbn0, encrypted-tbn1, etc.)
    const isEncryptedTbn = /^encrypted-tbn\d+\.gstatic\.com$/.test(parsedUrl.hostname);

    return isEncryptedTbn || allowedDomains.some(domain =>
      parsedUrl.hostname === domain ||
      parsedUrl.hostname.endsWith(`.${domain}`)
    );
  } catch {
    // Invalid URL
    return false;
  }
}

/**
 * Generates a proxy URL for an image that needs CORS bypassing
 * @param originalUrl The original image URL that has CORS restrictions
 * @returns The proxy endpoint URL that will fetch the image server-side
 */
export function generateProxyUrl(originalUrl: string): string {
  if (!originalUrl) {
    return '';
  }

  // Only proxy URLs that need it (from restricted domains)
  if (!isValidApifyImageUrl(originalUrl)) {
    // Return original URL if it's not from a domain we proxy
    return originalUrl;
  }

  // Encode the URL to safely pass it as a query parameter
  const encodedUrl = encodeURIComponent(originalUrl);

  // Return the proxy endpoint URL
  // Using absolute path that will work in both client and server contexts
  return `/api/proxy-image?url=${encodedUrl}`;
}

/**
 * Extracts and validates the original URL from a proxy request
 * @param proxyUrl The URL or query parameter value from the proxy request
 * @returns The validated original URL or null if invalid
 */
export function extractOriginalUrl(proxyUrl: string): string | null {
  if (!proxyUrl) {
    return null;
  }

  try {
    // Decode the URL parameter
    const decodedUrl = decodeURIComponent(proxyUrl);

    // Validate that it's from an allowed domain
    if (!isValidApifyImageUrl(decodedUrl)) {
      console.error('Proxy request for non-allowed domain:', decodedUrl);
      return null;
    }

    return decodedUrl;
  } catch (error) {
    console.error('Failed to decode proxy URL:', error);
    return null;
  }
}

/**
 * Determines if a URL needs to be proxied based on its domain
 * @param url The URL to check
 * @returns True if the URL should be proxied
 */
export function shouldProxyUrl(url: string): boolean {
  if (!url) {
    return false;
  }

  try {
    const parsedUrl = new URL(url);

    // Only proxy HTTPS URLs for security
    if (parsedUrl.protocol !== 'https:') {
      return false;
    }

    // Check if this is a domain that has CORS restrictions
    const corsRestrictedDomains = [
      'tpc.googlesyndication.com',
      'api.apify.com'
    ];

    // Also check for Google encrypted-tbn domains (encrypted-tbn0, encrypted-tbn1, etc.)
    const isEncryptedTbn = /^encrypted-tbn\d+\.gstatic\.com$/.test(parsedUrl.hostname);

    return isEncryptedTbn || corsRestrictedDomains.some(domain =>
      parsedUrl.hostname === domain ||
      parsedUrl.hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

/**
 * Checks if a URL is already a proxy URL
 */
export function isProxyUrl(url: string): boolean {
  return url.startsWith('/api/proxy-image');
}

/**
 * Ensures a URL is properly proxied if needed
 * Handles both original and already-proxied URLs
 */
export function ensureProxiedUrl(url: string): string {
  if (!url) return '';

  // Already proxied
  if (isProxyUrl(url)) {
    return url;
  }

  // Check if needs proxy
  if (shouldProxyUrl(url)) {
    return generateProxyUrl(url);
  }

  // Use as-is
  return url;
}