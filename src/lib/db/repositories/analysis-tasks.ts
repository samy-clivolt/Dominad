import { eq, sql, and } from "drizzle-orm";
import { db } from "../client";
import { analysisTasks, type AnalysisTask, type NewAnalysisTask } from "../schema";
import { logger } from "../../logger";

/**
 * Repository for analysis task CRUD operations
 * All methods now require userId for multi-tenant data isolation
 */

/**
 * Get analysis tasks by competitor ID (user-scoped)
 */
export const getByCompetitorId = async (competitorId: string, userId: string): Promise<AnalysisTask[]> => {
  try {
    logger.info(`Fetching analysis tasks for competitor ID: ${competitorId}`, { userId });
    const result = await db
      .select()
      .from(analysisTasks)
      .where(and(eq(analysisTasks.competitorId, competitorId), eq(analysisTasks.userId, userId)));
    logger.info(`Found ${result.length} analysis tasks for competitor ID: ${competitorId}`, { userId });
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch analysis tasks for competitor ID: ${competitorId}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Get an analysis task by ID (user-scoped)
 */
export const getById = async (id: string, userId: string): Promise<AnalysisTask | undefined> => {
  try {
    logger.info(`Fetching analysis task with ID: ${id}`, { userId });
    const result = await db
      .select()
      .from(analysisTasks)
      .where(and(eq(analysisTasks.id, id), eq(analysisTasks.userId, userId)));
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to fetch analysis task with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Create a new analysis task
 */
export const create = async (data: NewAnalysisTask): Promise<AnalysisTask> => {
  try {
    logger.info("Creating new analysis task", {
      type: data.type,
      competitorId: data.competitorId,
    });
    const result = await db.insert(analysisTasks).values(data).returning();
    logger.info(`Analysis task created with ID: ${result[0].id}`);
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error("Failed to create analysis task", { error, errorMessage, data });
    throw error;
  }
};

/**
 * Update an analysis task (user-scoped)
 */
export const update = async (
  id: string,
  userId: string,
  data: Partial<NewAnalysisTask>
): Promise<AnalysisTask | undefined> => {
  try {
    logger.info(`Updating analysis task with ID: ${id}`, { userId });
    const result = await db
      .update(analysisTasks)
      .set({
        ...data,
        updatedAt: sql`now()`,
      })
      .where(and(eq(analysisTasks.id, id), eq(analysisTasks.userId, userId)))
      .returning();

    if (result.length === 0) {
      logger.warn(`Analysis task not found with ID: ${id} or unauthorized`, { userId });
      return undefined;
    }

    logger.info(`Analysis task updated with ID: ${id}`, { userId });
    return result[0];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to update analysis task with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Delete an analysis task (user-scoped)
 */
export const remove = async (id: string, userId: string): Promise<boolean> => {
  try {
    logger.info(`Deleting analysis task with ID: ${id}`, { userId });
    const result = await db
      .delete(analysisTasks)
      .where(and(eq(analysisTasks.id, id), eq(analysisTasks.userId, userId)))
      .returning();

    if (result.length === 0) {
      logger.warn(`Analysis task not found with ID: ${id} or unauthorized`, { userId });
      return false;
    }

    logger.info(`Analysis task deleted with ID: ${id}`, { userId });
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to delete analysis task with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Update task progress (user-scoped)
 */
export const updateProgress = async (
  id: string,
  userId: string,
  progress: number
): Promise<AnalysisTask | undefined> => {
  try {
    logger.info(`Updating progress for analysis task with ID: ${id} to ${progress}%`, { userId });
    return await update(id, userId, { progress });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to update progress for analysis task with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Mark task as completed (user-scoped)
 */
export const complete = async (
  id: string,
  userId: string,
  results?: string
): Promise<AnalysisTask | undefined> => {
  try {
    logger.info(`Marking analysis task with ID: ${id} as completed`, { userId });
    return await update(id, userId, {
      status: "completed",
      progress: 100,
      endDate: new Date().toISOString(),
      results,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to complete analysis task with ID: ${id}`, { error, errorMessage, userId });
    throw error;
  }
};

/**
 * Mark task as failed (user-scoped)
 */
export const fail = async (
  id: string,
  userId: string,
  errorMessage: string
): Promise<AnalysisTask | undefined> => {
  try {
    logger.info(`Marking analysis task with ID: ${id} as failed`, { userId });
    return await update(id, userId, {
      status: "failed",
      endDate: new Date().toISOString(),
      errorMessage,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to mark analysis task with ID: ${id} as failed`, { error, errorMessage: errorMsg, userId });
    throw error;
  }
};
