import { eq, sql, and } from "drizzle-orm";
import { db } from "../client";
import { competitors, type Competitor, type NewCompetitor } from "../schema";
import { logger } from "../../logger";

/**
 * Repository for competitor CRUD operations
 * All methods now require userId for multi-tenant data isolation
 */

/**
 * Get all competitors for a specific user
 */
export const getAll = async (userId: string): Promise<Competitor[]> => {
  try {
    logger.info("Fetching all competitors", { userId });
    const result = await db.select().from(competitors).where(eq(competitors.userId, userId));
    logger.info(`Found ${result.length} competitors for user ${userId}`);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to fetch competitors", { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Get a competitor by ID (user-scoped)
 */
export const getById = async (id: string, userId: string): Promise<Competitor | undefined> => {
  try {
    logger.info(`Fetching competitor with ID: ${id}`, { userId });
    const result = await db
      .select()
      .from(competitors)
      .where(and(eq(competitors.id, id), eq(competitors.userId, userId)));
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch competitor with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Create a new competitor
 */
export const create = async (data: NewCompetitor): Promise<Competitor> => {
  try {
    logger.info("Creating new competitor", { name: data.name });
    const result = await db.insert(competitors).values(data).returning();
    logger.info(`Competitor created with ID: ${result[0].id}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create competitor", { error, errorMessage, data });
    throw error;
  }
};

/**
 * Update a competitor (user-scoped for security)
 */
export const update = async (
  id: string,
  userId: string,
  data: Partial<NewCompetitor>
): Promise<Competitor | undefined> => {
  try {
    logger.info(`Updating competitor with ID: ${id}`, { userId });
    const result = await db
      .update(competitors)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(and(eq(competitors.id, id), eq(competitors.userId, userId)))
      .returning();

    if (result.length === 0) {
      logger.warn(`Competitor not found with ID: ${id} or unauthorized`, { userId });
      return undefined;
    }

    logger.info(`Competitor updated with ID: ${id}`, { userId });
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to update competitor with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Delete a competitor (user-scoped for security)
 */
export const remove = async (id: string, userId: string): Promise<boolean> => {
  try {
    logger.info(`Deleting competitor with ID: ${id}`, { userId });
    const result = await db
      .delete(competitors)
      .where(and(eq(competitors.id, id), eq(competitors.userId, userId)))
      .returning();

    if (result.length === 0) {
      logger.warn(`Competitor not found with ID: ${id} or unauthorized`, { userId });
      return false;
    }

    logger.info(`Competitor deleted with ID: ${id}`, { userId });
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to delete competitor with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Toggle monitoring status for a competitor (user-scoped)
 */
export const toggleMonitoring = async (id: string, userId: string): Promise<Competitor | undefined> => {
  try {
    logger.info(`Toggling monitoring for competitor with ID: ${id}`, { userId });

    // First get the current state
    const current = await getById(id, userId);
    if (!current) {
      logger.warn(`Competitor not found with ID: ${id} or unauthorized`, { userId });
      return undefined;
    }

    // Toggle the monitoring state
    const result = await db
      .update(competitors)
      .set({
        isMonitoring: !current.isMonitoring,
        updatedAt: sql`now()`,
      })
      .where(and(eq(competitors.id, id), eq(competitors.userId, userId)))
      .returning();

    logger.info(`Monitoring toggled for competitor with ID: ${id}`, {
      isMonitoring: result[0].isMonitoring,
      userId,
    });
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to toggle monitoring for competitor with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Update the last analysis date for a competitor (user-scoped)
 * Called when a new image or text analysis is created for any of the competitor's ads
 */
export const updateLastAnalysisDate = async (
  competitorId: string,
  userId: string
): Promise<void> => {
  try {
    logger.info(`Updating last analysis date for competitor with ID: ${competitorId}`, { userId });

    const currentDate = new Date().toISOString();
    const result = await db
      .update(competitors)
      .set({
        lastAnalysisDate: currentDate,
        updatedAt: sql`now()`,
      })
      .where(and(eq(competitors.id, competitorId), eq(competitors.userId, userId)))
      .returning();

    if (result.length === 0) {
      logger.warn(`Competitor not found with ID: ${competitorId} or unauthorized`, { userId });
      return;
    }

    logger.info(`Last analysis date updated for competitor with ID: ${competitorId}`, {
      lastAnalysisDate: currentDate,
      userId,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to update last analysis date for competitor with ID: ${competitorId}`, {
      error,
      errorMessage,
      userId,
    });
    // Don't throw - we don't want to fail the analysis creation if this metadata update fails
    // The error is already logged
  }
};
