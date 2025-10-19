#!/usr/bin/env tsx

/**
 * Database setup script
 * Initializes the database and runs migrations
 * Usage: pnpm db:setup
 */

import 'dotenv/config';
import { testConnection } from "../src/lib/db/client";
import { runMigrations } from "../src/lib/db/migrations";
import { logger } from "../src/lib/logger";

async function setup() {
  try {
    logger.info("=== Database Setup Started ===");

    // Test database connection
    logger.info("Testing database connection...");
    const connected = await testConnection();

    if (!connected) {
      logger.error("Failed to connect to database");
      process.exit(1);
    }

    // Run migrations
    logger.info("Running migrations...");
    await runMigrations();

    logger.info("=== Database Setup Completed Successfully ===");
    process.exit(0);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Database setup failed", { error, errorMessage });
    process.exit(1);
  }
}

setup();
