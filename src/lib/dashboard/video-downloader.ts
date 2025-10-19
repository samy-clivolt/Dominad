/**
 * Video Downloader Utility
 *
 * Downloads videos from YouTube URLs using JavaScript-based downloader (works in serverless)
 * or yt-dlp (for local development) and stores them in the public directory for static serving.
 */

import { logger } from '../logger';
import {
  downloadYouTubeVideo,
  isYouTubeDownloadAvailable,
  isValidYouTubeUrl,
} from './youtube-downloader';
import {
  getVideoStoragePath,
  getVideoPublicUrl,
  ensureVideoDirectory,
  cleanupVideo,
  logStorageEnvironment,
} from './video-storage';

/**
 * Result of a video download attempt
 */
export interface VideoDownloadResult {
  success: boolean;
  videoPath?: string;
  error?: string;
}

/**
 * Downloads a video from YouTube and saves it to the public directory
 *
 * Uses JavaScript-based downloader (works in serverless environments like Vercel)
 * with automatic fallback to yt-dlp if available locally.
 *
 * @param youtubeUrl - The YouTube URL to download from
 * @param creativeId - The creative ID to use for the filename
 * @param maxRetries - Maximum number of retry attempts (default: 2)
 * @returns Promise with download result
 *
 * @example
 * const result = await downloadVideoFromYouTube('https://youtube.com/watch?v=abc123', 'CR123');
 * if (result.success) {
 *   console.log('Video available at:', result.videoPath);
 * }
 */
export async function downloadVideoFromYouTube(
  youtubeUrl: string,
  creativeId: string,
  maxRetries: number = 2
): Promise<VideoDownloadResult> {
  // Log storage environment for debugging (especially on Vercel)
  if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
    logStorageEnvironment();
  }

  // Validate YouTube URL
  if (!isValidYouTubeUrl(youtubeUrl)) {
    const error = 'Invalid YouTube URL';
    logger.warn('Video download failed: Invalid URL', { youtubeUrl, creativeId });
    return { success: false, error };
  }

  // Prepare output path using video storage utility
  const outputFileName = `${creativeId}.mp4`;
  const outputPath = getVideoStoragePath(outputFileName);
  const publicUrl = getVideoPublicUrl(outputFileName);

  logger.info('Starting video download', {
    youtubeUrl,
    creativeId,
    outputPath,
    publicUrl,
    maxRetries,
  });

  // Ensure storage directory exists
  try {
    await ensureVideoDirectory();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to ensure directory';
    logger.error('Failed to ensure video directory', {
      error,
      errorMessage,
      outputPath
    });
    return {
      success: false,
      error: errorMessage,
    };
  }

  // Use the new YouTube downloader abstraction
  const result = await downloadYouTubeVideo(youtubeUrl, outputPath, {
    maxRetries,
    format: 'mp4',
    quality: 'highest',
  });

  if (result.success) {
    logger.info('Video downloaded successfully', {
      youtubeUrl,
      creativeId,
      outputPath,
      publicUrl,
      strategy: result.strategy,
    });
    return {
      success: true,
      videoPath: publicUrl,
    };
  } else {
    logger.error('Video download failed', {
      error: new Error(result.error || 'Failed to download video'),
      errorMessage: result.error || 'Failed to download video',
      youtubeUrl,
      creativeId,
      outputPath,
      strategy: result.strategy,
    });

    // Attempt cleanup if file was partially created
    if (result.filePath) {
      await cleanupVideo(result.filePath);
    }

    return {
      success: false,
      error: result.error || 'Failed to download video',
    };
  }
}

/**
 * Checks if YouTube download functionality is available
 *
 * This now checks for both JavaScript-based downloader (always available)
 * and optional yt-dlp binary (for local development).
 *
 * @returns Promise<boolean> - Always returns true since JavaScript downloader is included
 */
export async function isYtDlpInstalled(): Promise<boolean> {
  const availability = await isYouTubeDownloadAvailable();

  logger.info('YouTube download availability', {
    available: availability.available,
    strategies: availability.strategies,
  });

  return availability.available;
}
