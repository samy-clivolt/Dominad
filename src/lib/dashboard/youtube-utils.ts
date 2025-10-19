/**
 * YouTube Utility Functions
 *
 * Provides utilities for extracting video IDs, generating thumbnail URLs,
 * and creating embed URLs for YouTube videos.
 */

/**
 * Extracts the YouTube video ID from various YouTube URL formats
 * @param url - YouTube URL (e.g., https://www.youtube.com/watch?v=VIDEO_ID, https://youtu.be/VIDEO_ID)
 * @returns The video ID if found, null otherwise
 */
export function extractYouTubeVideoId(url: string): string | null {
  try {
    const urlObj = new URL(url);

    // Handle youtu.be short URLs
    if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.slice(1); // Remove leading slash
      return videoId || null;
    }

    // Handle youtube.com URLs
    if (urlObj.hostname === 'www.youtube.com' || urlObj.hostname === 'youtube.com' || urlObj.hostname === 'm.youtube.com') {
      // Handle /watch?v=VIDEO_ID format
      const videoId = urlObj.searchParams.get('v');
      if (videoId) {
        return videoId;
      }

      // Handle /embed/VIDEO_ID format
      if (urlObj.pathname.startsWith('/embed/')) {
        return urlObj.pathname.slice(7);
      }

      // Handle /v/VIDEO_ID format
      if (urlObj.pathname.startsWith('/v/')) {
        return urlObj.pathname.slice(3);
      }
    }

    return null;
  } catch {
    // Invalid URL
    return null;
  }
}

/**
 * Generates a YouTube thumbnail URL from a video ID
 * @param videoId - YouTube video ID
 * @param quality - Thumbnail quality (default: 'hqdefault' - always available)
 * @returns YouTube thumbnail URL
 */
export function generateYouTubeThumbnailUrl(
  videoId: string,
  quality: 'maxresdefault' | 'hqdefault' | 'mqdefault' | 'sddefault' | 'default' = 'hqdefault'
): string {
  return `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
}

/**
 * Generates a YouTube embed URL for iframe player
 * @param videoId - YouTube video ID
 * @returns YouTube embed URL with standard parameters
 */
export function generateYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1`;
}

/**
 * Checks if a URL is a valid YouTube URL
 * @param url - URL to check
 * @returns true if the URL is a YouTube URL, false otherwise
 */
export function isYouTubeUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    return (
      hostname === 'www.youtube.com' ||
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'youtu.be'
    );
  } catch {
    return false;
  }
}

/**
 * Checks if a URL is a valid YouTube watch URL with an extractable video ID
 * @param url - URL to check
 * @returns true if the URL is a YouTube URL with a valid video ID, false otherwise
 */
export function isYouTubeWatchUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }

  // Check if it's a YouTube URL first
  if (!isYouTubeUrl(url)) {
    return false;
  }

  // Check if we can extract a valid video ID
  const videoId = extractYouTubeVideoId(url);
  return videoId !== null && videoId.length > 0;
}

/**
 * Response from YouTube thumbnail API
 */
export interface YouTubeVideoMetadata {
  success: boolean;
  thumbnailUrl?: string;
  title?: string;
  publishedAt?: string;
  viewCount?: number;
  error?: string;
}

/**
 * Response from YouTube Data API v3 (direct API call)
 */
export interface YouTubeMetadataResult {
  success: boolean;
  title?: string;
  description?: string;
  publishedAt?: string;
  duration?: string;
  error?: string;
}

/**
 * Fetches YouTube video metadata (thumbnail, title, published date) from internal API
 * @param videoId - YouTube video ID
 * @returns Promise with metadata or error
 */
export async function fetchYouTubeVideoMetadata(
  videoId: string
): Promise<YouTubeVideoMetadata> {
  try {
    const response = await fetch(`/api/youtube/thumbnail?videoId=${videoId}`);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.warn('YouTube API request failed:', {
        status: response.status,
        error: errorData.error,
      });

      // Return fallback with generated thumbnail
      return {
        success: false,
        thumbnailUrl: generateYouTubeThumbnailUrl(videoId, 'hqdefault'),
        error: errorData.error || 'Failed to fetch video metadata'
      };
    }

    const data: YouTubeVideoMetadata = await response.json();

    // If API succeeded but no thumbnail, use fallback
    if (data.success && !data.thumbnailUrl) {
      return {
        ...data,
        thumbnailUrl: generateYouTubeThumbnailUrl(videoId, 'hqdefault')
      };
    }

    return data;
  } catch (error) {
    console.error('Error fetching YouTube video metadata:', error);

    // Return fallback with generated thumbnail
    return {
      success: false,
      thumbnailUrl: generateYouTubeThumbnailUrl(videoId, 'hqdefault'),
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Fetches YouTube video metadata directly from YouTube Data API v3
 * This is used for server-side operations like repairing untitled ad variations
 * @param videoId - YouTube video ID
 * @returns Promise with metadata result
 */
export async function fetchYouTubeMetadataFromAPI(
  videoId: string
): Promise<YouTubeMetadataResult> {
  // Check if API key is configured
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    console.warn('YOUTUBE_API_KEY environment variable is not set');
    return {
      success: false,
      error: 'API key not configured'
    };
  }

  try {
    // Build YouTube Data API v3 URL
    const url = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,contentDetails&key=${apiKey}`;

    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      const errorMessage = errorData.error?.message || 'Unknown error';

      console.warn('YouTube Data API request failed:', {
        videoId,
        status: response.status,
        error: errorMessage,
      });

      return {
        success: false,
        error: response.status === 404 ? 'Video not found' : errorMessage
      };
    }

    const data = await response.json();

    // Check if video exists in response
    if (!data.items || data.items.length === 0) {
      console.warn('Video not found or unavailable:', { videoId });
      return {
        success: false,
        error: 'Video not found'
      };
    }

    const video = data.items[0];
    const snippet = video.snippet;
    const contentDetails = video.contentDetails;

    // Check if video is available (not private/deleted)
    if (!snippet) {
      console.warn('Video unavailable (possibly private or deleted):', { videoId });
      return {
        success: false,
        error: 'Video unavailable'
      };
    }

    return {
      success: true,
      title: snippet.title,
      description: snippet.description || '',
      publishedAt: snippet.publishedAt,
      duration: contentDetails?.duration,
    };
  } catch (error) {
    console.warn('Error fetching YouTube metadata from API:', {
      videoId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
