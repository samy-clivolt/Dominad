import { sql } from "drizzle-orm";
import { text, integer, boolean, jsonb, timestamp, pgTable, index, real } from "drizzle-orm/pg-core";

/**
 * Competitors table
 * Stores information about business competitors being tracked
 */
export const competitors = pgTable(
  "competitors",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(), // References auth.users(id) in Supabase
    name: text("name").notNull(),
    website: text("website").notNull(),
    domain: text("domain").notNull(),
    status: text("status").notNull().default("Active"), // 'Active' | 'Inactive' | 'Monitoring'
    googleAdvertiserId: text("google_advertiser_id").notNull(),
    targetCountries: jsonb("target_countries").$type<string[]>().default(sql`'[]'::jsonb`),
    targetLanguages: jsonb("target_languages").$type<string[]>().default(sql`'[]'::jsonb`),
    niche: text("niche").notNull().default(""),
    industry: text("industry").notNull().default(""),
    lastAnalysisDate: text("last_analysis_date"), // ISO date string
    isMonitoring: boolean("is_monitoring").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    googleAdvertiserIdIdx: index("google_advertiser_id_idx").on(table.googleAdvertiserId),
    statusIdx: index("status_idx").on(table.status),
    userIdIdx: index("competitors_user_id_idx").on(table.userId),
  })
);

/**
 * @deprecated This table is deprecated and will be removed in a future version.
 * Use ad_creatives, ad_variations, and ad_region_stats tables instead.
 *
 * Ads table (OLD - DEPRECATED)
 * Stores scraped advertisements from various platforms
 */
export const ads = pgTable(
  "ads",
  {
    id: text("id").primaryKey(),
    competitorId: text("competitor_id")
      .notNull()
      .references(() => competitors.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    platform: text("platform").notNull(), // 'Google Search' | 'Google Display' | 'YouTube' | 'Facebook' | 'Instagram' | 'LinkedIn'
    imageUrl: text("image_url"),
    detectedDate: text("detected_date").notNull(), // ISO date string
    firstSeenDate: text("first_seen_date").notNull(), // ISO date string
    lastSeenDate: text("last_seen_date").notNull(), // ISO date string
    status: text("status").notNull().default("Active"), // 'Active' | 'Paused' | 'Removed'
    adType: text("ad_type").notNull(), // e.g., "text", "video", "image", "carousel"
    targetKeywords: jsonb("target_keywords").$type<string[]>(),
    clickThroughUrl: text("click_through_url"),
    previewUrl: text("preview_url"),
    videoUrl: text("video_url"),
    impressionsLowerBound: integer("impressions_lower_bound"),
    impressionsUpperBound: integer("impressions_upper_bound"),
    regions: jsonb("regions").$type<string[]>(),
    variations: jsonb("variations"), // Raw Apify variation data (ApifyVariation[])
    regionStats: jsonb("region_stats"), // Raw Apify region stats data (ApifyRegionStat[])
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    competitorIdIdx: index("ads_competitor_id_idx").on(table.competitorId),
    platformIdx: index("ads_platform_idx").on(table.platform),
    statusIdx: index("ads_status_idx").on(table.status),
    detectedDateIdx: index("ads_detected_date_idx").on(table.detectedDate),
  })
);

/**
 * Ad Creatives table (NEW - Normalized Schema)
 * Stores unique ad creatives (parent entity from Apify)
 * Each creative can have multiple variations and regional stats
 */
export const adCreatives = pgTable(
  "ad_creatives",
  {
    id: text("id").primaryKey(), // Apify creative ID (e.g., "CR10435096316668280833")
    competitorId: text("competitor_id")
      .notNull()
      .references(() => competitors.id, { onDelete: "cascade" }),
    advertiserId: text("advertiser_id").notNull(), // Apify advertiser ID
    advertiserName: text("advertiser_name").notNull(), // Advertiser name from Apify
    format: text("format").notNull(), // Ad format: TEXT, IMAGE, VIDEO
    platform: text("platform").notNull(), // Primary platform: YouTube, Google Search, etc.
    previewUrl: text("preview_url").notNull(), // URL to ad preview
    videoUrl: text("video_url"), // YouTube video URL for VIDEO ads (nullable)
    adType: text("ad_type").notNull(), // Mapped ad type: text, image, video
    firstSeenDate: text("first_seen_date").notNull(), // ISO date - earliest detection across all regions
    lastSeenDate: text("last_seen_date").notNull(), // ISO date - most recent detection across all regions
    detectedDate: text("detected_date").notNull(), // ISO date - when first scraped by us
    status: text("status").notNull().default("Active"), // Active, Paused, Removed
    impressionsLowerBound: integer("impressions_lower_bound"), // Total impressions lower bound
    impressionsUpperBound: integer("impressions_upper_bound"), // Total impressions upper bound
    views: integer("views"), // YouTube view count (nullable - only for video ads)
    regions: jsonb("regions").$type<string[]>().notNull().default(sql`'[]'::jsonb`), // Array of region codes where ad is shown
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    competitorIdIdx: index("ad_creatives_competitor_id_idx").on(table.competitorId),
    platformIdx: index("ad_creatives_platform_idx").on(table.platform),
    statusIdx: index("ad_creatives_status_idx").on(table.status),
    detectedDateIdx: index("ad_creatives_detected_date_idx").on(table.detectedDate),
    advertiserIdIdx: index("ad_creatives_advertiser_id_idx").on(table.advertiserId), // For deduplication
  })
);

/**
 * Ad Variations table (NEW - Normalized Schema)
 * Stores ad copy variations for each creative
 * Each variation represents different headline/description combinations
 */
export const adVariations = pgTable(
  "ad_variations",
  {
    id: text("id").primaryKey(), // Composite key: ${creative_id}-${variation_hash}
    creativeId: text("creative_id")
      .notNull()
      .references(() => adCreatives.id, { onDelete: "cascade" }),
    headline: text("headline").notNull(), // Ad headline text
    description: text("description").notNull(), // Ad description text
    clickThroughUrl: text("click_through_url"), // Landing page URL
    imageUrl: text("image_url"), // Thumbnail or logo URL (nullable)
    targetKeywords: jsonb("target_keywords").$type<string[]>().default(sql`'[]'::jsonb`), // Array of keywords
    firstSeenDate: text("first_seen_date").notNull(), // When this variation was first detected
    lastSeenDate: text("last_seen_date").notNull(), // When this variation was last seen
    status: text("status").notNull().default("Active"), // Active, Paused, Removed
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    creativeIdIdx: index("ad_variations_creative_id_idx").on(table.creativeId),
    statusIdx: index("ad_variations_status_idx").on(table.status),
    // Unique constraint to prevent duplicate variations
    uniqueVariation: index("ad_variations_unique_idx").on(table.creativeId, table.headline, table.description),
  })
);

/**
 * Ad Region Stats table (NEW - Normalized Schema)
 * Stores regional impression statistics with historical tracking
 * Time-series data for analyzing impression trends over time
 */
export const adRegionStats = pgTable(
  "ad_region_stats",
  {
    id: text("id").primaryKey(), // Generated nanoid
    creativeId: text("creative_id")
      .notNull()
      .references(() => adCreatives.id, { onDelete: "cascade" }),
    regionCode: text("region_code").notNull(), // ISO country code (FR, BE, US, etc.)
    regionName: text("region_name").notNull(), // Full region name
    firstShown: text("first_shown").notNull(), // Date in YYYY-MM-DD format
    lastShown: text("last_shown").notNull(), // Date in YYYY-MM-DD format
    impressionsLowerBound: integer("impressions_lower_bound"), // Total impressions lower bound (nullable)
    impressionsUpperBound: integer("impressions_upper_bound"), // Total impressions upper bound (nullable)
    snapshotDate: text("snapshot_date").notNull(), // Date when this snapshot was taken (ISO string)
    surfaceStats: jsonb("surface_stats"), // Array of ApifySurfaceServingStat (nullable)
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    creativeIdIdx: index("ad_region_stats_creative_id_idx").on(table.creativeId),
    regionCodeIdx: index("ad_region_stats_region_code_idx").on(table.regionCode),
    snapshotDateIdx: index("ad_region_stats_snapshot_date_idx").on(table.snapshotDate),
    // Composite index for time-series queries
    timeSeriesIdx: index("ad_region_stats_timeseries_idx").on(table.creativeId, table.regionCode, table.snapshotDate),
  })
);

/**
 * Analysis tasks table
 * Tracks AI-driven competitor analysis tasks
 */
export const analysisTasks = pgTable(
  "analysis_tasks",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(), // References auth.users(id) in Supabase
    competitorId: text("competitor_id")
      .notNull()
      .references(() => competitors.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // 'full-scan' | 'keyword-analysis' | 'creative-analysis' | 'strategy-review'
    status: text("status").notNull().default("pending"), // 'pending' | 'running' | 'completed' | 'failed'
    parameters: jsonb("parameters").notNull(), // ScanParameters as JSON
    startDate: text("start_date").notNull(), // ISO date string
    endDate: text("end_date"), // ISO date string
    progress: integer("progress").notNull().default(0), // 0-100
    results: text("results"), // JSON string or text summary
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    competitorIdIdx: index("tasks_competitor_id_idx").on(table.competitorId),
    statusIdx: index("tasks_status_idx").on(table.status),
    typeIdx: index("tasks_type_idx").on(table.type),
    userIdIdx: index("analysis_tasks_user_id_idx").on(table.userId),
  })
);

/**
 * Ad insights table
 * Stores metrics and trends for competitor advertising
 */
export const adInsights = pgTable(
  "ad_insights",
  {
    id: text("id").primaryKey(),
    competitorId: text("competitor_id")
      .notNull()
      .references(() => competitors.id, { onDelete: "cascade" }),
    metricName: text("metric_name").notNull(),
    value: real("value").notNull(),
    previousValue: real("previous_value").notNull(),
    trend: text("trend").notNull(), // 'up' | 'down' | 'stable'
    period: text("period").notNull(), // e.g., "last-7-days", "last-30-days", "Q4-2024"
    category: text("category").notNull(), // e.g., "frequency", "messaging", "budget", "strategy", "ai-marketing-analysis"
    aiAnalysis: jsonb("ai_analysis"), // JSONB column for storing AI video analysis results
    landingPageAnalysis: jsonb("landing_page_analysis"), // JSONB column for storing landing page analysis results
    imageAnalysis: jsonb("image_analysis"), // JSONB column for storing image ad analysis results
    textAnalysis: jsonb("text_analysis"), // JSONB column for storing text ad analysis results
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    competitorIdIdx: index("insights_competitor_id_idx").on(table.competitorId),
    categoryIdx: index("insights_category_idx").on(table.category),
    periodIdx: index("insights_period_idx").on(table.period),
  })
);

// Type exports for use in repositories and API routes
export type Competitor = typeof competitors.$inferSelect;
export type NewCompetitor = typeof competitors.$inferInsert;

// @deprecated Use AdCreative instead
export type Ad = typeof ads.$inferSelect;
// @deprecated Use NewAdCreative instead
export type NewAd = typeof ads.$inferInsert;

// New normalized schema types
export type AdCreative = typeof adCreatives.$inferSelect;
export type NewAdCreative = typeof adCreatives.$inferInsert;
export type AdVariation = typeof adVariations.$inferSelect;
export type NewAdVariation = typeof adVariations.$inferInsert;
export type AdRegionStat = typeof adRegionStats.$inferSelect;
export type NewAdRegionStat = typeof adRegionStats.$inferInsert;

export type AnalysisTask = typeof analysisTasks.$inferSelect;
export type NewAnalysisTask = typeof analysisTasks.$inferInsert;
export type AdInsight = typeof adInsights.$inferSelect;
export type NewAdInsight = typeof adInsights.$inferInsert;

/**
 * Reports table
 * Stores AI-generated analysis reports for competitor ads
 * Reports now link to specific ads through the reportAds junction table
 */
export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(), // References auth.users(id) in Supabase
    competitorId: text("competitor_id")
      .notNull()
      .references(() => competitors.id, { onDelete: "cascade" }),
    competitorName: text("competitor_name").notNull(),
    type: text("type").notNull(), // 'Bulk Analysis' | 'Component Analysis' | 'Landing Page Analysis'
    name: text("name").notNull(),
    date: text("date").notNull(), // ISO date string
    status: text("status").notNull().default("Published"), // 'Draft' | 'Published' | 'Archived'
    analysisType: text("analysis_type").notNull(), // 'bulk-ads' | 'component-specific' | 'landing-page-full'
    filters: jsonb("filters"), // JSON object containing filter options
    results: jsonb("results").notNull(), // JSON object containing analysis results
    insights: jsonb("insights"), // JSON array of key insights
    metadata: jsonb("metadata"), // JSON object for additional metadata
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    competitorIdIdx: index("reports_competitor_id_idx").on(table.competitorId),
    typeIdx: index("reports_type_idx").on(table.type),
    analysisTypeIdx: index("reports_analysis_type_idx").on(table.analysisType),
    dateIdx: index("reports_date_idx").on(table.date),
    userIdIdx: index("reports_user_id_idx").on(table.userId),
  })
);

export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;

/**
 * Report Ads Junction table
 * Creates a many-to-many relationship between reports and ad creatives
 * Tracks which specific ad creatives were analyzed in each report
 */
export const reportAds = pgTable(
  "report_ads",
  {
    id: text("id").primaryKey(),
    reportId: text("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    adId: text("ad_id")
      .notNull()
      .references(() => adCreatives.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    reportIdIdx: index("report_ads_report_id_idx").on(table.reportId),
    adIdIdx: index("report_ads_ad_id_idx").on(table.adId),
    // Unique constraint to prevent duplicate entries
    uniqueReportAd: index("report_ads_unique_idx").on(table.reportId, table.adId),
  })
);

export type ReportAd = typeof reportAds.$inferSelect;
export type NewReportAd = typeof reportAds.$inferInsert;
