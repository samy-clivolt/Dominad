#!/usr/bin/env tsx
/**
 * Test script for video-analysis-advanced tool
 *
 * This script:
 * 1. Downloads a YouTube video to test with
 * 2. Tests the video-analysis-advanced tool with the downloaded video
 * 3. Outputs detailed logs and results
 *
 * Usage:
 *   pnpm tsx scripts/test-video-analysis.ts
 *
 * Or with a specific YouTube URL:
 *   pnpm tsx scripts/test-video-analysis.ts https://www.youtube.com/watch?v=VIDEO_ID
 */

import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
import { downloadVideoFromYouTube } from '../src/lib/dashboard/video-downloader';
import { getVideoStoragePath } from '../src/lib/dashboard/video-storage';
import { videoAnalysisAdvanced } from '../src/mastra/tools/video-analysis-advanced';

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), '.env') });

// ANSI color codes for better console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function log(message: string, color: keyof typeof colors = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title: string) {
  console.log('\n' + '='.repeat(80));
  log(title, 'bright');
  console.log('='.repeat(80) + '\n');
}

async function main() {
  try {
    // Check for GOOGLE_API_KEY
    if (!process.env.GOOGLE_API_KEY) {
      log('❌ ERROR: GOOGLE_API_KEY not found in environment variables', 'red');
      log('Please add GOOGLE_API_KEY to your .env file', 'yellow');
      process.exit(1);
    }

    log('✅ GOOGLE_API_KEY found', 'green');

    // Get YouTube URL from command line args or use default
    const youtubeUrl = process.argv[2] || 'https://www.youtube.com/watch?v=6X13Gm2HUJQ';

    logSection('Step 1: Download YouTube Video');
    log(`YouTube URL: ${youtubeUrl}`, 'cyan');

    const creativeId = `test-video-${Date.now()}`;
    log(`Creative ID: ${creativeId}`, 'cyan');

    log('\nDownloading video...', 'yellow');
    const downloadResult = await downloadVideoFromYouTube(youtubeUrl, creativeId, 2);

    if (!downloadResult.success) {
      log(`❌ Download failed: ${downloadResult.error}`, 'red');
      process.exit(1);
    }

    log('✅ Video downloaded successfully', 'green');
    log(`Public URL: ${downloadResult.videoPath}`, 'cyan');

    // Get the actual file path
    const videoPath = getVideoStoragePath(`${creativeId}.mp4`);
    log(`File path: ${videoPath}`, 'cyan');

    // Check if file exists and get its size
    try {
      const stats = await fs.stat(videoPath);
      const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
      log(`File size: ${sizeInMB} MB`, 'cyan');

      if (stats.size === 0) {
        log('❌ ERROR: Downloaded file is empty (0 bytes)', 'red');
        process.exit(1);
      }
    } catch (error) {
      log(`❌ ERROR: Cannot access video file: ${error}`, 'red');
      process.exit(1);
    }

    logSection('Step 2: Test Video Analysis Tool');
    log('Calling video-analysis-advanced tool...', 'yellow');
    log(`Video source: ${videoPath}`, 'cyan');

    const startTime = Date.now();

    // Call the tool with the local file path
    const result = await videoAnalysisAdvanced.execute({
      context: {
        videoSource: videoPath,
      },
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    logSection('Step 3: Results');
    log(`Analysis completed in ${duration} seconds`, 'cyan');

    if (result.success) {
      log('✅ Analysis successful!', 'green');

      if (result.analysis) {
        logSection('Analysis Results');

        // Display key fields
        log('\n📊 Summary:', 'bright');
        console.log(result.analysis.summary);

        log('\n🎯 Hook Analysis:', 'bright');
        console.log(`Type: ${result.analysis.hook_type}`);
        console.log(`Score: ${result.analysis.hook_score}/10`);
        console.log(`Duration: ${result.analysis.hook_duration}`);
        console.log(`Analysis: ${result.analysis.hook_analysis}`);

        log('\n🎬 Video Characteristics:', 'bright');
        console.log(`Type: ${result.analysis.video_type}`);
        console.log(`Pacing: ${result.analysis.pacing}`);
        console.log(`Duration: ${result.analysis.duration}`);
        console.log(`Scene changes: ${result.analysis.scene_changes}`);

        log('\n💡 Key Messages:', 'bright');
        result.analysis.key_messages.forEach((msg, idx) => {
          console.log(`${idx + 1}. ${msg}`);
        });

        log('\n🎨 Visual Elements:', 'bright');
        result.analysis.visual_elements.forEach((elem, idx) => {
          console.log(`${idx + 1}. ${elem}`);
        });

        log('\n📝 Text on Screen:', 'bright');
        if (result.analysis.text_on_screen.length > 0) {
          result.analysis.text_on_screen.forEach((text, idx) => {
            console.log(`${idx + 1}. ${text}`);
          });
        } else {
          console.log('No text on screen');
        }

        log('\n🎯 Target Audience:', 'bright');
        console.log(result.analysis.target_audience);

        log('\n😊 Emotional Tone:', 'bright');
        console.log(result.analysis.emotional_tone);

        log('\n📈 Marketing Insights:', 'bright');
        console.log(result.analysis.marketing_insights);

        log('\n🏆 Competitive Advantages:', 'bright');
        console.log(result.analysis.competitive_advantages);

        if (result.analysis.problem_presented) {
          log('\n❗ Problem/Solution Structure:', 'bright');
          console.log(`Problem: ${result.analysis.problem_description}`);
          console.log(`Problem timestamp: ${result.analysis.problem_timestamp}`);
          console.log(`Solution: ${result.analysis.solution_description}`);
          console.log(`Solution timestamp: ${result.analysis.solution_timestamp}`);
        }

        if (result.analysis.has_demonstration) {
          log('\n🎥 Demonstration:', 'bright');
          console.log(result.analysis.demonstration_details);
        }

        if (result.analysis.has_testimonials) {
          log('\n💬 Testimonials:', 'bright');
          console.log(result.analysis.testimonial_details);
        }

        log('\n📣 Call to Action:', 'bright');
        console.log(`Verbal: ${result.analysis.cta_verbal || 'None'}`);
        console.log(`Visual: ${result.analysis.cta_visual || 'None'}`);
        console.log(`Timestamp: ${result.analysis.cta_timestamp || 'N/A'}`);
        console.log(`Urgency: ${result.analysis.cta_urgency}`);

        log('\n🔖 Brand Elements:', 'bright');
        result.analysis.brand_elements.forEach((elem, idx) => {
          console.log(`${idx + 1}. ${elem}`);
        });

        // Save full results to JSON file
        logSection('Saving Results');
        const outputPath = path.join(process.cwd(), 'logs/yt-scraper', `video-analysis-${creativeId}.json`);
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
        await fs.writeFile(outputPath, JSON.stringify(result.analysis, null, 2));
        log(`✅ Full results saved to: ${outputPath}`, 'green');
      }
    } else {
      log('❌ Analysis failed!', 'red');
      log(`Error: ${result.error}`, 'red');
    }

    logSection('Test Complete');
    log('🎉 All tests completed successfully!', 'green');

  } catch (error) {
    log('\n❌ FATAL ERROR', 'red');
    console.error(error);
    process.exit(1);
  }
}

// Run the main function
main();
