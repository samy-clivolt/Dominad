import { NextRequest, NextResponse } from 'next/server';
import { extractOriginalUrl } from '@/lib/dashboard/image-proxy-utils';

/**
 * API endpoint to proxy images from CORS-restricted domains
 * Fetches images server-side and returns them to the client with proper headers
 */
export async function GET(request: NextRequest) {
  try {
    // Extract the URL from query parameters
    const url = request.nextUrl.searchParams.get('url');

    if (!url) {
      return NextResponse.json(
        { error: 'Missing url parameter' },
        { status: 400 }
      );
    }

    // Validate and extract the original URL
    const originalUrl = extractOriginalUrl(url);

    if (!originalUrl) {
      return NextResponse.json(
        { error: 'Invalid or unauthorized URL' },
        { status: 400 }
      );
    }

    // Fetch the image from the original URL
    const imageResponse = await fetch(originalUrl, {
      headers: {
        // Add user agent to avoid being blocked
        'User-Agent': 'Mozilla/5.0 (compatible; AdScout/1.0)',
      },
      // Follow redirects
      redirect: 'follow',
      // Set a reasonable timeout
      signal: AbortSignal.timeout(10000), // 10 seconds
    });

    // Handle non-successful responses
    if (!imageResponse.ok) {
      console.error(`Failed to fetch image from ${originalUrl}: ${imageResponse.status}`);

      // Return appropriate error status
      if (imageResponse.status === 404) {
        return NextResponse.json(
          { error: 'Image not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to fetch image' },
        { status: imageResponse.status || 500 }
      );
    }

    // Get the image data as a buffer
    const imageBuffer = await imageResponse.arrayBuffer();

    // Get the content type from the original response
    const contentType = imageResponse.headers.get('content-type') || 'image/jpeg';

    // Create response headers
    const headers = new Headers();

    // Set content type
    headers.set('Content-Type', contentType);

    // Set cache headers for performance (cache for 1 hour)
    headers.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');

    // Add CORS headers to allow client-side access
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Access-Control-Allow-Methods', 'GET');

    // Return the image with proper headers
    return new NextResponse(imageBuffer, {
      status: 200,
      headers,
    });

  } catch (error) {
    // Log the error for debugging
    console.error('Image proxy error:', error);

    // Handle timeout errors
    if (error instanceof Error && error.name === 'AbortError') {
      return NextResponse.json(
        { error: 'Request timeout' },
        { status: 408 }
      );
    }

    // Handle network errors
    if (error instanceof Error && error.message.includes('fetch')) {
      return NextResponse.json(
        { error: 'Network error fetching image' },
        { status: 502 }
      );
    }

    // Generic error response
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Handle OPTIONS requests for CORS preflight
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}