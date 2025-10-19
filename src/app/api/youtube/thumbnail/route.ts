/**
 * YouTube Data API Integration
 *
 * Fetches high-quality thumbnails and video metadata from YouTube Data API v3.
 * Requires YOUTUBE_API_KEY environment variable.
 */

import { NextRequest, NextResponse } from 'next/server';

interface YouTubeVideoSnippet {
  title: string;
  publishedAt: string;
  thumbnails: {
    default?: { url: string };
    medium?: { url: string };
    high?: { url: string };
    standard?: { url: string };
    maxres?: { url: string };
  };
}

interface YouTubeVideoItem {
  id: string;
  snippet: YouTubeVideoSnippet;
  statistics?: {
    viewCount?: string;
  };
}

interface YouTubeAPIResponse {
  items: YouTubeVideoItem[];
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const videoId = searchParams.get('videoId');

    // Validate videoId parameter
    if (!videoId) {
      return NextResponse.json(
        { success: false, error: 'Missing videoId parameter' },
        { status: 400 }
      );
    }

    // Check for API key
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      console.warn('YOUTUBE_API_KEY is not configured. Thumbnail API will not work.');
      return NextResponse.json(
        {
          success: false,
          error: 'YouTube API key not configured. Add YOUTUBE_API_KEY to your .env file.'
        },
        { status: 500 }
      );
    }

    // Fetch video metadata from YouTube Data API v3
    const youtubeApiUrl = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,statistics&key=${apiKey}`;

    const response = await fetch(youtubeApiUrl);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('YouTube API request failed:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });

      return NextResponse.json(
        {
          success: false,
          error: `YouTube API request failed: ${response.statusText}`
        },
        { status: response.status }
      );
    }

    const data: YouTubeAPIResponse = await response.json();

    // Check if video was found
    if (!data.items || data.items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      );
    }

    const video = data.items[0];
    const snippet = video.snippet;
    const statistics = video.statistics;

    // Extract thumbnail URL (prefer maxres > high > medium > default)
    const thumbnailUrl =
      snippet.thumbnails.maxres?.url ||
      snippet.thumbnails.high?.url ||
      snippet.thumbnails.medium?.url ||
      snippet.thumbnails.default?.url;

    if (!thumbnailUrl) {
      return NextResponse.json(
        { success: false, error: 'No thumbnail available for this video' },
        { status: 404 }
      );
    }

    // Extract view count and parse to integer
    const viewCount = statistics?.viewCount ? parseInt(statistics.viewCount, 10) : undefined;

    // Return metadata
    return NextResponse.json({
      success: true,
      thumbnailUrl,
      title: snippet.title,
      publishedAt: snippet.publishedAt,
      viewCount,
    });

  } catch (error) {
    console.error('Error fetching YouTube video metadata:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}
