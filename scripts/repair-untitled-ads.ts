#!/usr/bin/env tsx
/**
 * Manual Repair Script for Untitled YouTube Ad Variations
 *
 * This script finds ad_variations with "Untitled Ad" headlines and fetches
 * the actual YouTube video metadata from the YouTube Data API v3, then updates
 * the database records with the correct title and description.
 *
 * Usage: pnpm db:repair-untitled
 *
 * Requirements:
 * - YOUTUBE_API_KEY environment variable must be set
 * - Database must be accessible (TURSO_DATABASE_URL or local DATABASE_URL)
 *
 * Features:
 * - Uses shared repair utility module for consistency with automatic repair
 * - Idempotent (safe to run multiple times)
 * - Detailed progress logging with summary statistics
 * - Graceful error handling for missing/private videos
 * - API rate limit awareness (100ms delay between API calls)
 */

import { repairUntitledVariations } from '../src/lib/dashboard/youtube-metadata-repair';
import { testConnection } from '../src/lib/db/client';
import { logger } from '../src/lib/logger';

/**
 * Main function for manual repair script
 */
async function main() {
  try {
    logger.info('=== Manual Repair Script Started ===');

    // Test database connection
    const connected = await testConnection();
    if (!connected) {
      logger.error('Database connection failed');
      process.exit(1);
    }

    logger.info('Database connection successful');

    // Check for YouTube API key
    if (!process.env.YOUTUBE_API_KEY) {
      logger.error('YOUTUBE_API_KEY environment variable is not set');
      logger.info('Add YOUTUBE_API_KEY to your .env file to enable YouTube metadata fetching');
      logger.info('Get your API key from: https://console.cloud.google.com/apis/credentials');
      process.exit(1);
    }

    logger.info('YouTube API key configured');

    // Run the repair
    const startTime = Date.now();
    const summary = await repairUntitledVariations();
    const duration = Date.now() - startTime;

    // Log comprehensive summary
    logger.info('=== Repair Completed Successfully ===');
    logger.info('Summary:', {
      totalProcessed: summary.totalProcessed,
      successful: summary.successful,
      failed: summary.failed,
      skipped: summary.skipped,
      successRate: summary.totalProcessed > 0
        ? `${((summary.successful / summary.totalProcessed) * 100).toFixed(1)}%`
        : '0%',
      duration: `${(duration / 1000).toFixed(2)}s`,
    });

    // Log individual failures for debugging
    const failures = summary.results.filter((r) => r.status === 'failed');
    if (failures.length > 0) {
      logger.warn('Failed repairs:', {
        count: failures.length,
        reasons: failures.map((f) => ({ id: f.variationId, reason: f.reason })),
      });
    }

    // Log successful repairs for verification
    const successes = summary.results.filter((r) => r.status === 'success');
    if (successes.length > 0 && successes.length <= 10) {
      // Only log first 10 to avoid cluttering logs
      logger.info('Successful repairs (sample):', {
        count: successes.length,
        examples: successes.slice(0, 10).map((s) => ({
          id: s.variationId,
          newTitle: s.newTitle,
        })),
      });
    }

    process.exit(0);
  } catch (error) {
    logger.error('Repair script failed', {
      error,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    });
    process.exit(1);
  }
}

main();
