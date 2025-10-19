import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, client } from "./client";
import { logger } from "../logger";

/**
 * Run database migrations
 * This function should be called at application startup in development
 */
export const runMigrations = async () => {
  try {
    logger.info("Starting database migrations...");

    await migrate(db, { migrationsFolder: "./drizzle" });

    logger.info("Database migrations completed successfully");
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Database migrations failed", { error, errorMessage });
    throw error;
  }
};

/**
 * Close database connection
 */
export const closeConnection = async () => {
  try {
    await client.end();
    logger.info("Database connection closed");
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to close database connection", { error, errorMessage });
  }
};
