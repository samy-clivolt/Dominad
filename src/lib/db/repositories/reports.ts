/**
 * Reports repository
 * CRUD operations for analysis reports
 * All methods now require userId for multi-tenant data isolation
 */

import { eq, and, desc, asc } from "drizzle-orm";
import { db } from "../client";
import { reports, type Report, type NewReport } from "../schema";
import { nanoid } from "nanoid";
import { reportAdsRepository } from "./report-ads";

/**
 * Get all reports with optional filtering (user-scoped)
 */
export async function getAll(userId: string, options?: {
  competitorId?: string;
  type?: string;
  analysisType?: string;
  limit?: number;
  offset?: number;
  orderBy?: 'date' | 'createdAt' | 'name';
  orderDirection?: 'asc' | 'desc';
}): Promise<Report[]> {
  try {
    // Build the query dynamically with a type-safe approach
    const conditions = [eq(reports.userId, userId)]; // Always filter by user
    if (options?.competitorId) {
      conditions.push(eq(reports.competitorId, options.competitorId));
    }
    if (options?.type) {
      conditions.push(eq(reports.type, options.type));
    }
    if (options?.analysisType) {
      conditions.push(eq(reports.analysisType, options.analysisType));
    }

    // Determine ordering
    const orderField = options?.orderBy === 'name' ? reports.name :
                      options?.orderBy === 'createdAt' ? reports.createdAt :
                      reports.date;
    const orderFn = options?.orderDirection === 'asc' ? asc : desc;

    // Build complete query
    const baseQuery = db.select().from(reports);
    const withWhere = conditions.length > 0
      ? baseQuery.where(and(...conditions))
      : baseQuery;
    const withOrder = withWhere.orderBy(orderFn(orderField));
    const withLimit = options?.limit
      ? withOrder.limit(options.limit)
      : withOrder;
    const finalQuery = options?.offset
      ? withLimit.offset(options.offset)
      : withLimit;

    return await finalQuery;
  } catch (error) {
    console.error("[reports.getAll] Error fetching reports:", error);
    throw new Error("Failed to fetch reports");
  }
}

/**
 * Get a single report by ID (user-scoped)
 */
export async function getById(id: string, userId: string): Promise<Report | null> {
  try {
    const result = await db
      .select()
      .from(reports)
      .where(and(eq(reports.id, id), eq(reports.userId, userId)))
      .limit(1);

    return result[0] || null;
  } catch (error) {
    console.error(`[reports.getById] Error fetching report ${id}:`, error);
    throw new Error("Failed to fetch report");
  }
}

/**
 * Get a report with associated ad IDs (user-scoped)
 * Includes the array of ad IDs that were analyzed in this report
 */
export async function getWithAds(id: string, userId: string): Promise<(Report & { adIds: string[] }) | null> {
  try {
    const report = await getById(id, userId);
    if (!report) {
      return null;
    }

    const adIds = await reportAdsRepository.getAdsByReportId(id);

    return {
      ...report,
      adIds,
    };
  } catch (error) {
    console.error(`[reports.getWithAds] Error fetching report with ads ${id}:`, error);
    throw new Error("Failed to fetch report with ads");
  }
}

/**
 * Get all reports for a specific competitor (user-scoped)
 */
export async function getByCompetitorId(competitorId: string, userId: string): Promise<Report[]> {
  try {
    return await db
      .select()
      .from(reports)
      .where(and(eq(reports.competitorId, competitorId), eq(reports.userId, userId)))
      .orderBy(desc(reports.date));
  } catch (error) {
    console.error(`[reports.getByCompetitorId] Error fetching reports for competitor ${competitorId}:`, error);
    throw new Error("Failed to fetch competitor reports");
  }
}

/**
 * Get reports by type (user-scoped)
 */
export async function getByType(type: string, userId: string): Promise<Report[]> {
  try {
    return await db
      .select()
      .from(reports)
      .where(and(eq(reports.type, type), eq(reports.userId, userId)))
      .orderBy(desc(reports.date));
  } catch (error) {
    console.error(`[reports.getByType] Error fetching reports of type ${type}:`, error);
    throw new Error("Failed to fetch reports by type");
  }
}

/**
 * Get reports by analysis type (user-scoped)
 */
export async function getByAnalysisType(analysisType: string, userId: string): Promise<Report[]> {
  try {
    return await db
      .select()
      .from(reports)
      .where(and(eq(reports.analysisType, analysisType), eq(reports.userId, userId)))
      .orderBy(desc(reports.date));
  } catch (error) {
    console.error(`[reports.getByAnalysisType] Error fetching reports of analysis type ${analysisType}:`, error);
    throw new Error("Failed to fetch reports by analysis type");
  }
}

/**
 * Create a new report
 * @param data - Report data
 * @param adIds - Optional array of ad IDs to associate with this report
 */
export async function create(
  data: Omit<NewReport, 'id' | 'createdAt' | 'updatedAt'>,
  adIds?: string[]
): Promise<Report> {
  try {
    const newReport: NewReport = {
      id: nanoid(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await db.insert(reports).values(newReport);

    // Link ads to report if adIds provided
    if (adIds && adIds.length > 0) {
      await reportAdsRepository.linkAdsToReport(newReport.id, adIds);
    }

    const created = await getById(newReport.id, data.userId);
    if (!created) {
      throw new Error("Failed to retrieve created report");
    }

    return created;
  } catch (error) {
    console.error("[reports.create] Error creating report:", error);
    throw new Error("Failed to create report");
  }
}

/**
 * Update an existing report (user-scoped)
 */
export async function update(
  id: string,
  userId: string,
  data: Partial<Omit<NewReport, 'id' | 'createdAt' | 'competitorId' | 'userId'>>
): Promise<Report> {
  try {
    const updateData = {
      ...data,
      updatedAt: new Date(),
    };

    await db
      .update(reports)
      .set(updateData)
      .where(and(eq(reports.id, id), eq(reports.userId, userId)));

    const updated = await getById(id, userId);
    if (!updated) {
      throw new Error("Report not found after update");
    }

    return updated;
  } catch (error) {
    console.error(`[reports.update] Error updating report ${id}:`, error);
    throw new Error("Failed to update report");
  }
}

/**
 * Delete a report (user-scoped)
 */
export async function remove(id: string, userId: string): Promise<void> {
  try {
    await db
      .delete(reports)
      .where(and(eq(reports.id, id), eq(reports.userId, userId)));
  } catch (error) {
    console.error(`[reports.remove] Error deleting report ${id}:`, error);
    throw new Error("Failed to delete report");
  }
}

/**
 * Count total reports (user-scoped)
 */
export async function count(userId: string, options?: {
  competitorId?: string;
  type?: string;
  analysisType?: string;
}): Promise<number> {
  try {
    const conditions = [eq(reports.userId, userId)]; // Always filter by user
    if (options?.competitorId) {
      conditions.push(eq(reports.competitorId, options.competitorId));
    }
    if (options?.type) {
      conditions.push(eq(reports.type, options.type));
    }
    if (options?.analysisType) {
      conditions.push(eq(reports.analysisType, options.analysisType));
    }

    const baseQuery = db.select().from(reports);
    const finalQuery = conditions.length > 0
      ? baseQuery.where(and(...conditions))
      : baseQuery;

    const result = await finalQuery;
    return result.length;
  } catch (error) {
    console.error("[reports.count] Error counting reports:", error);
    throw new Error("Failed to count reports");
  }
}
