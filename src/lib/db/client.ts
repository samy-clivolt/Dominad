import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { logger } from "../logger";

// Initialize PostgreSQL client
const getClient = () => {
  try {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error("DATABASE_URL environment variable is not set");
    }

    logger.info("Connecting to Supabase PostgreSQL database...");

    // Create postgres client with proper configuration
    return postgres(databaseUrl, {
      max: 10, // Maximum connections in the pool
      idle_timeout: 20, // Close idle connections after 20 seconds
      connect_timeout: 10, // Connection timeout in seconds
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to initialize database client", { error, errorMessage });
    throw error;
  }
};

// Create the client
export const client = getClient();

// Create Drizzle ORM instance
export const db = drizzle(client, { schema });

// Test connection
export const testConnection = async () => {
  try {
    await client`SELECT 1`;
    logger.info("Database connection successful");
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Database connection failed", { error, errorMessage });
    return false;
  }
};
