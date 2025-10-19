/**
 * YouTube Downloader Abstraction Layer
 *
 * Provides multiple strategies for downloading YouTube videos:
 * 1. youtubei.js (primary - pure JavaScript, serverless-compatible, supports unlisted videos)
 * 2. yt-dlp binary (fallback for local development only)
 *
 * Automatically selects the best strategy based on environment and availability.
 */

import { Innertube, UniversalCache } from 'youtubei.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import { promises as fs, createWriteStream } from 'fs';
import path from 'path';
import { logger } from '../logger';
import { isServerlessEnvironment } from './video-storage';

const execAsync = promisify(exec);

export interface YouTubeDownloadOptions {
  preferLocal?: boolean; // Prefer yt-dlp over JavaScript library if available
  maxRetries?: number; // Maximum number of retry attempts
  quality?: 'highest' | 'lowest' | string; // Quality preference
  format?: 'mp4' | 'webm' | 'any'; // Format preference
}

export interface YouTubeDownloadResult {
  success: boolean;
  filePath?: string; // Path to downloaded file
  error?: string;
  strategy?: 'youtubei.js' | 'yt-dlp' | 'failed';
}

/**
 * Validates if a URL is a valid YouTube URL
 */
export function isValidYouTubeUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url);
    return (
      parsedUrl.hostname === 'www.youtube.com' ||
      parsedUrl.hostname === 'youtube.com' ||
      parsedUrl.hostname === 'youtu.be' ||
      parsedUrl.hostname === 'm.youtube.com'
    );
  } catch {
    return false;
  }
}

/**
 * Checks if yt-dlp is installed on the system
 */
async function isYtDlpInstalled(): Promise<boolean> {
  try {
    await execAsync('yt-dlp --version', { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Extracts video ID from YouTube URL
 * Supports all common YouTube URL formats
 *
 * Examples:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/watch?v=VIDEO_ID&other=params
 */
function extractVideoId(youtubeUrl: string): string {
  try {
    const url = new URL(youtubeUrl);

    // Handle youtu.be format
    if (url.hostname === 'youtu.be') {
      return url.pathname.slice(1); // Remove leading slash
    }

    // Handle youtube.com/watch format
    if (url.pathname === '/watch') {
      const videoId = url.searchParams.get('v');
      if (!videoId) {
        throw new Error('No video ID found in URL');
      }
      return videoId;
    }

    throw new Error('Unsupported YouTube URL format');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Invalid URL';
    throw new Error(`Failed to extract video ID: ${errorMessage}`);
  }
}

/**
 * Downloads YouTube video using youtubei.js (pure JavaScript)
 * Primary option - works reliably in serverless environments and supports unlisted videos
 *
 * Note: Currently downloads best quality mp4. Future versions may add quality/format options.
 */
async function downloadWithYouTubeiJS(
  youtubeUrl: string,
  outputPath: string
): Promise<YouTubeDownloadResult> {
  const isServerless = isServerlessEnvironment();

  try {
    logger.info('Downloading with youtubei.js', {
      youtubeUrl,
      outputPath,
      isServerless
    });

    // Initialize Innertube with optional cookies for unlisted/private videos
    // Note: Currently youtubei.js requires a JavaScript runtime for deciphering URLs
    // which is not yet configured, so downloads will fall back to yt-dlp if available
    const yt = await Innertube.create({
      cookie: process.env.YOUTUBE_COOKIES, // Optional - only needed for unlisted videos
      cache: new UniversalCache(false), // Disable cache persistence for serverless
      generate_session_locally: true, // Generate session data locally to avoid bot detection
    });

    // Extract video ID from URL
    const videoId = extractVideoId(youtubeUrl);
    logger.info('Extracted video ID', { videoId });

    // Fetch video info
    const info = await yt.getInfo(videoId);

    // Log video metadata for debugging
    logger.info('Video metadata', {
      title: info.basic_info.title,
      duration: info.basic_info.duration,
      isUnlisted: info.basic_info.is_unlisted,
      isPrivate: info.basic_info.is_private,
    });

    // Download video stream with best quality
    const stream = await info.download({
      type: 'video+audio',
      quality: 'best',
      format: 'mp4'
    });

    // Pipe stream to file
    const result = await new Promise<YouTubeDownloadResult>(async (resolve) => {
      const writeStream = createWriteStream(outputPath);

      writeStream.on('error', (error: Error) => {
        logger.error('Write stream error', { error, errorMessage: error.message, outputPath });
        resolve({
          success: false,
          error: error.message,
          strategy: 'failed',
        });
      });

      writeStream.on('finish', () => {
        logger.info('Video downloaded successfully with youtubei.js', { outputPath });
        resolve({
          success: true,
          filePath: outputPath,
          strategy: 'youtubei.js',
        });
      });

      try {
        // Pipe the stream
        for await (const chunk of stream) {
          writeStream.write(chunk);
        }
        writeStream.end();
      } catch (streamError) {
        const streamErrorMessage = streamError instanceof Error ? streamError.message : 'Stream error';
        logger.error('Stream iteration error', { error: streamError, errorMessage: streamErrorMessage });
        writeStream.end();
        resolve({
          success: false,
          error: streamErrorMessage,
          strategy: 'failed',
        });
      }
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    // Provide actionable error messages
    let enhancedError = errorMessage;
    if (errorMessage.includes('unavailable')) {
      enhancedError = 'Video unavailable - it may have been deleted or made private';
    } else if (errorMessage.includes('age') || errorMessage.includes('restricted')) {
      enhancedError = 'Age-restricted video - try setting YOUTUBE_COOKIES environment variable';
    } else if (errorMessage.includes('private')) {
      enhancedError = 'Private video - set YOUTUBE_COOKIES to access with authenticated account';
    } else if (errorMessage.includes('unlisted')) {
      enhancedError = 'Unlisted video - set YOUTUBE_COOKIES to access with authenticated account';
    }

    logger.error('youtubei.js download failed', {
      error,
      errorMessage,
      enhancedError,
      youtubeUrl,
      hasCookies: !!process.env.YOUTUBE_COOKIES
    });

    return {
      success: false,
      error: enhancedError,
      strategy: 'failed',
    };
  }
}

/**
 * Downloads YouTube video using yt-dlp binary
 * Preferred for local development if installed
 */
async function downloadWithYtDlp(
  youtubeUrl: string,
  outputPath: string,
  options: YouTubeDownloadOptions = {}
): Promise<YouTubeDownloadResult> {
  try {
    logger.info('Downloading with yt-dlp', { youtubeUrl, outputPath });

    // Build yt-dlp command
    const formatArg = options.format === 'webm'
      ? 'best[ext=webm]/best'
      : 'best[ext=mp4]/best';

    const command = `yt-dlp -f '${formatArg}' --no-playlist -o "${outputPath}" "${youtubeUrl}"`;

    // Execute yt-dlp with longer timeout for large videos
    const { stdout, stderr } = await execAsync(command, {
      timeout: 180000, // 3 minute timeout (was 60s)
      maxBuffer: 50 * 1024 * 1024, // 50MB buffer (was 10MB)
    });

    logger.info('yt-dlp command completed', {
      stdout: stdout.slice(0, 200), // Log first 200 chars
      stderr: stderr ? stderr.slice(0, 200) : 'No stderr',
    });

    // Verify file was created AND has content
    try {
      const stats = await fs.stat(outputPath);

      if (stats.size === 0) {
        throw new Error('Video file was created but is empty (0 bytes)');
      }

      if (stats.size < 1024) {
        logger.warn('Video file is suspiciously small', {
          outputPath,
          sizeBytes: stats.size,
        });
      }

      logger.info('Video downloaded successfully with yt-dlp', {
        outputPath,
        sizeBytes: stats.size,
        sizeMB: (stats.size / (1024 * 1024)).toFixed(2),
      });

      return {
        success: true,
        filePath: outputPath,
        strategy: 'yt-dlp',
      };
    } catch (statError) {
      const errorMsg = statError instanceof Error ? statError.message : 'File not found';
      throw new Error(`Video file verification failed: ${errorMsg}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('yt-dlp download failed', { error, errorMessage, youtubeUrl });
    return {
      success: false,
      error: errorMessage,
      strategy: 'failed',
    };
  }
}

/**
 * Main function to download YouTube videos with automatic strategy selection
 *
 * @param youtubeUrl - The YouTube URL to download
 * @param outputPath - Where to save the downloaded video
 * @param options - Download options
 * @returns Download result with success status and file path
 */
export async function downloadYouTubeVideo(
  youtubeUrl: string,
  outputPath: string,
  options: YouTubeDownloadOptions = {}
): Promise<YouTubeDownloadResult> {
  // Validate YouTube URL
  if (!isValidYouTubeUrl(youtubeUrl)) {
    logger.warn('Invalid YouTube URL', { youtubeUrl });
    return {
      success: false,
      error: 'Invalid YouTube URL',
      strategy: 'failed',
    };
  }

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  const isServerless = isServerlessEnvironment();

  try {
    await fs.mkdir(outputDir, { recursive: true });
    logger.info('Output directory ensured', {
      outputDir,
      isServerless,
      isTemp: outputDir.startsWith('/tmp')
    });

    // Verify directory is writable (especially important on Vercel)
    try {
      await fs.access(outputDir, fs.constants.W_OK);
    } catch (accessError) {
      const accessMsg = accessError instanceof Error ? accessError.message : 'Not writable';
      throw new Error(`Output directory not writable: ${accessMsg}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to create output directory';
    const isPermissionError = errorMessage.includes('EACCES') || errorMessage.includes('permission');
    const isDiskError = errorMessage.includes('ENOSPC') || errorMessage.includes('no space');

    logger.error('Failed to create or verify output directory', {
      error,
      errorMessage,
      outputDir,
      isServerless,
      isPermissionError,
      isDiskError,
      cwd: process.cwd(),
    });

    return {
      success: false,
      error: `Failed to create output directory: ${errorMessage}`,
      strategy: 'failed',
    };
  }

  const maxRetries = options.maxRetries ?? 2;

  // Determine strategy based on environment and preferences
  // isServerless already declared above for directory creation
  const ytDlpAvailable = !isServerless && (await isYtDlpInstalled());

  logger.info('YouTube download strategy selection', {
    isServerless,
    ytDlpAvailable,
    preferLocal: options.preferLocal,
    outputPath,
    outputDir,
    env: {
      VERCEL: process.env.VERCEL,
      AWS_LAMBDA: process.env.AWS_LAMBDA_FUNCTION_NAME,
      NODE_ENV: process.env.NODE_ENV,
      VERCEL_REGION: process.env.VERCEL_REGION,
    }
  });

  // Strategy selection (pure JavaScript first for serverless compatibility):
  // 1. youtubei.js (primary - pure JavaScript, works in serverless, supports unlisted)
  // 2. yt-dlp binary (only if available locally, skipped in serverless)

  let result: YouTubeDownloadResult;

  // Always try youtubei.js first (most reliable pure JS solution)
  result = await downloadWithYouTubeiJS(youtubeUrl, outputPath);

  // If JS library failed and we have local yt-dlp binary, try that
  if (!result.success && ytDlpAvailable) {
    logger.warn('youtubei.js failed, trying local yt-dlp binary');

    // Clean up any empty file created by youtubei.js before trying yt-dlp
    try {
      const stats = await fs.stat(outputPath);
      if (stats.size === 0) {
        logger.info('Removing empty file created by youtubei.js', { outputPath });
        await fs.unlink(outputPath);
      }
    } catch {
      // File doesn't exist, that's fine
    }

    result = await downloadWithYtDlp(youtubeUrl, outputPath, options);
  }

  // Retry logic if initial attempt failed
  if (!result.success && maxRetries > 0) {
    logger.info('Retrying download', { retriesLeft: maxRetries });

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));

      // Retry with youtubei.js (most reliable)
      result = await downloadWithYouTubeiJS(youtubeUrl, outputPath);

      if (result.success) {
        logger.info('Download succeeded on retry', { attempt });
        break;
      }
    }
  }

  return result;
}

/**
 * Checks if YouTube downloading is available
 * Pure JavaScript library is always available
 */
export async function isYouTubeDownloadAvailable(): Promise<{
  available: boolean;
  strategies: string[];
}> {
  const strategies: string[] = [
    'youtubei.js', // Always available via youtubei.js npm package
  ];

  if (await isYtDlpInstalled()) {
    strategies.push('yt-dlp');
  }

  return {
    available: strategies.length > 0,
    strategies,
  };
}
