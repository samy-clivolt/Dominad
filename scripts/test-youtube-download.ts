/**
 * Test script for YouTube video download functionality
 *
 * Tests both JavaScript-based downloader (youtubei.js) and yt-dlp binary (if available)
 * to ensure the new serverless-compatible download system works correctly.
 *
 * Usage:
 *   pnpm tsx scripts/test-youtube-download.ts
 */

import path from 'path';
import { promises as fs } from 'fs';
import {
  downloadYouTubeVideo,
  isYouTubeDownloadAvailable,
  isValidYouTubeUrl,
} from '../src/lib/dashboard/youtube-downloader';

// Test YouTube video URL (short public domain video)
const TEST_VIDEO_URL = 'https://www.youtube.com/watch?v=jNQXAC9IVRw'; // "Me at the zoo" - First YouTube video (18 seconds)

async function testYouTubeDownload() {
  console.log('\n=== YouTube Download Functionality Test ===\n');

  // Test 1: Check availability
  console.log('Test 1: Checking YouTube download availability...');
  const availability = await isYouTubeDownloadAvailable();
  console.log('✓ Available:', availability.available);
  console.log('✓ Strategies:', availability.strategies.join(', '));
  console.log('');

  // Test 2: URL validation
  console.log('Test 2: Testing URL validation...');
  const validUrls = [
    'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    'https://youtube.com/watch?v=jNQXAC9IVRw',
    'https://youtu.be/jNQXAC9IVRw',
    'https://m.youtube.com/watch?v=jNQXAC9IVRw',
  ];

  const invalidUrls = [
    'https://example.com/video',
    'not-a-url',
    'https://vimeo.com/12345',
  ];

  for (const url of validUrls) {
    const isValid = isValidYouTubeUrl(url);
    if (!isValid) {
      throw new Error(`Expected ${url} to be valid, but it was not`);
    }
  }
  console.log('✓ All valid URLs recognized correctly');

  for (const url of invalidUrls) {
    const isValid = isValidYouTubeUrl(url);
    if (isValid) {
      throw new Error(`Expected ${url} to be invalid, but it was recognized as valid`);
    }
  }
  console.log('✓ All invalid URLs rejected correctly');
  console.log('');

  // Test 3: Download video using JavaScript library
  console.log('Test 3: Downloading test video using JavaScript library...');
  console.log('Video URL:', TEST_VIDEO_URL);

  const tempDir = path.join(process.cwd(), 'temp-test-downloads');
  await fs.mkdir(tempDir, { recursive: true });

  const testFilePath = path.join(tempDir, 'test-video-youtubei.mp4');

  try {
    const result = await downloadYouTubeVideo(TEST_VIDEO_URL, testFilePath, {
      format: 'mp4',
      quality: 'highest',
      maxRetries: 1,
    });

    if (!result.success) {
      console.error('✗ Download failed:', result.error);
      console.error('Strategy used:', result.strategy);
      throw new Error(`Download failed: ${result.error}`);
    }

    console.log('✓ Download succeeded');
    console.log('✓ Strategy used:', result.strategy);
    console.log('✓ File path:', result.filePath);

    // Verify file exists and has content
    const stats = await fs.stat(testFilePath);
    console.log('✓ File size:', Math.round(stats.size / 1024), 'KB');

    if (stats.size === 0) {
      throw new Error('Downloaded file is empty');
    }

    console.log('✓ File has content');

    // Clean up test file
    await fs.unlink(testFilePath);
    console.log('✓ Test file cleaned up');
  } catch (error) {
    console.error('✗ Test failed:', error);
    // Try to clean up even if test failed
    try {
      await fs.unlink(testFilePath);
    } catch {
      // Ignore cleanup errors
    }
    throw error;
  }

  console.log('');

  // Test 4: Test with preferLocal option (if yt-dlp is available)
  console.log('Test 4: Testing with preferLocal option...');

  if (availability.strategies.includes('yt-dlp')) {
    const testFilePathLocal = path.join(tempDir, 'test-video-ytdlp.mp4');

    try {
      const result = await downloadYouTubeVideo(TEST_VIDEO_URL, testFilePathLocal, {
        format: 'mp4',
        quality: 'highest',
        maxRetries: 1,
        preferLocal: true, // Prefer yt-dlp if available
      });

      if (!result.success) {
        console.error('✗ Download with yt-dlp failed:', result.error);
        console.error('Strategy used:', result.strategy);
        throw new Error(`Download failed: ${result.error}`);
      }

      console.log('✓ Download with preferLocal succeeded');
      console.log('✓ Strategy used:', result.strategy);

      // Verify file exists
      const stats = await fs.stat(testFilePathLocal);
      console.log('✓ File size:', Math.round(stats.size / 1024), 'KB');

      // Clean up
      await fs.unlink(testFilePathLocal);
      console.log('✓ Test file cleaned up');
    } catch (error) {
      console.error('✗ Test with yt-dlp failed:', error);
      try {
        await fs.unlink(testFilePathLocal);
      } catch {
        // Ignore cleanup errors
      }
      throw error;
    }
  } else {
    console.log('⊘ Skipping yt-dlp test (not installed)');
    console.log('  Install with: brew install yt-dlp (macOS) or pip install yt-dlp');
  }

  console.log('');

  // Test 5: Test with unlisted video (requires YOUTUBE_COOKIES)
  console.log('Test 5: Testing unlisted video download with cookies...');

  if (process.env.YOUTUBE_COOKIES) {
    console.log('✓ YOUTUBE_COOKIES environment variable is set');
    console.log('⊘ Skipping actual unlisted video test (would require specific unlisted URL)');
    console.log('  To test: Set an unlisted video URL and run this test');
  } else {
    console.log('⊘ Skipping unlisted video test (YOUTUBE_COOKIES not set)');
    console.log('  To enable: Set YOUTUBE_COOKIES environment variable with your YouTube cookies');
  }

  console.log('');

  // Clean up temp directory
  try {
    await fs.rmdir(tempDir);
    console.log('✓ Temp directory cleaned up');
  } catch {
    console.log('⚠ Could not remove temp directory (may contain other files)');
  }

  console.log('\n=== All Tests Passed! ===\n');
  console.log('Summary:');
  console.log('✓ YouTube download availability checked');
  console.log('✓ URL validation working correctly');
  console.log('✓ youtubei.js downloader working');
  if (availability.strategies.includes('yt-dlp')) {
    console.log('✓ yt-dlp binary working');
  } else {
    console.log('⊘ yt-dlp binary not available (optional)');
  }
  console.log('\nThe application is ready for deployment to serverless environments!');
}

// Run the test
testYouTubeDownload()
  .then(() => {
    console.log('\n✓ Test completed successfully\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n✗ Test failed with error:\n');
    console.error(error);
    console.log('\n');
    process.exit(1);
  });
