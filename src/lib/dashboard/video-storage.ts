import { mkdir, unlink } from 'fs/promises';
import path from 'path';

/**
 * Video storage utility to handle environment-aware storage paths
 * for local development vs serverless (Vercel) environments
 */

interface StorageConfig {
  storagePath: string;
  publicUrl: string | null;
  isServerless: boolean;
}

/**
 * Detect if running in a serverless environment
 */
export function isServerlessEnvironment(): boolean {
  return (
    process.env.VERCEL === '1' ||
    !!process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NODE_ENV === 'production'
  );
}

/**
 * Get the appropriate storage path for video files based on environment
 * @param filename The video filename
 * @returns Full path to where the video should be stored
 */
export function getVideoStoragePath(filename: string): string {
  const isServerless = isServerlessEnvironment();

  if (isServerless) {
    // Vercel/serverless: use /tmp (only writable directory)
    const tmpPath = path.join('/tmp', 'videos', filename);

    if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
      console.log('[VideoStorage] Using serverless storage path:', tmpPath);
      console.log('[VideoStorage] Environment:', {
        VERCEL: process.env.VERCEL,
        AWS_LAMBDA: process.env.AWS_LAMBDA_FUNCTION_NAME,
        NODE_ENV: process.env.NODE_ENV,
      });
    }

    return tmpPath;
  }

  // Local development: use public/videos/ directory
  const publicPath = path.join(process.cwd(), 'public', 'videos', filename);

  if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
    console.log('[VideoStorage] Using local storage path:', publicPath);
  }

  return publicPath;
}

/**
 * Get the public URL or path for accessing the video
 * @param filename The video filename
 * @returns Public URL/path for the video
 */
export function getVideoPublicUrl(filename: string): string {
  const isServerless = isServerlessEnvironment();

  if (isServerless) {
    // On serverless, videos in /tmp are not publicly accessible
    // Return the /tmp path - the consumer will need to handle reading the file
    const tmpPath = `/tmp/videos/${filename}`;

    if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
      console.log('[VideoStorage] Serverless: returning tmp path (not publicly accessible):', tmpPath);
    }

    return tmpPath;
  }

  // Local development: return public URL path
  const publicUrl = `/videos/${filename}`;

  if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
    console.log('[VideoStorage] Local: returning public URL:', publicUrl);
  }

  return publicUrl;
}

/**
 * Ensure the video storage directory exists
 * Creates the directory if it doesn't exist
 */
export async function ensureVideoDirectory(): Promise<void> {
  const isServerless = isServerlessEnvironment();
  const dirPath = isServerless
    ? path.join('/tmp', 'videos')
    : path.join(process.cwd(), 'public', 'videos');

  try {
    await mkdir(dirPath, { recursive: true });

    if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
      console.log('[VideoStorage] Ensured directory exists:', dirPath);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[VideoStorage] Failed to create directory:', dirPath, errorMessage);

    // Re-throw with more context
    throw new Error(
      `Failed to create video storage directory at ${dirPath}: ${errorMessage}`
    );
  }
}

/**
 * Clean up a video file
 * Safely deletes the video file with error handling
 * @param filePath Full path to the video file to delete
 */
export async function cleanupVideo(filePath: string): Promise<void> {
  try {
    await unlink(filePath);

    if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
      console.log('[VideoStorage] Successfully cleaned up video:', filePath);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    // Log but don't throw - cleanup failures shouldn't break the flow
    console.warn('[VideoStorage] Failed to cleanup video:', filePath, errorMessage);

    if (process.env.DEBUG_VIDEO_DOWNLOAD === 'true') {
      console.warn('[VideoStorage] Cleanup error details:', error);
    }
  }
}

/**
 * Get storage configuration for the current environment
 * @param filename The video filename
 * @returns Storage configuration object
 */
export function getStorageConfig(filename: string): StorageConfig {
  const isServerless = isServerlessEnvironment();
  const storagePath = getVideoStoragePath(filename);
  const publicUrl = getVideoPublicUrl(filename);

  return {
    storagePath,
    publicUrl: isServerless ? null : publicUrl, // null on serverless (not publicly accessible)
    isServerless,
  };
}

/**
 * Get the cache directory path for ytdl-core player scripts
 * @returns Path to cache directory based on environment
 */
export function getYtdlCoreCachePath(): string {
  const isServerless = isServerlessEnvironment();

  if (isServerless) {
    // On serverless, use /tmp for cache
    return path.join('/tmp', '.ytdl-core-cache');
  }

  // Local development: use project directory cache
  return path.join(process.cwd(), '.ytdl-core-cache');
}

/**
 * Log storage environment information (useful for debugging)
 */
export function logStorageEnvironment(): void {
  const isServerless = isServerlessEnvironment();

  console.log('[VideoStorage] Environment Information:', {
    isServerless,
    platform: process.platform,
    nodeVersion: process.version,
    env: {
      VERCEL: process.env.VERCEL,
      AWS_LAMBDA_FUNCTION_NAME: process.env.AWS_LAMBDA_FUNCTION_NAME,
      NODE_ENV: process.env.NODE_ENV,
      VERCEL_REGION: process.env.VERCEL_REGION,
    },
    tmpDir: '/tmp',
    cwd: process.cwd(),
  });
}
