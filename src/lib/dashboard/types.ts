/**
 * Dashboard type definitions for the Dominad application
 */

// Status types for competitors
export type CompetitorStatus = 'Active' | 'Inactive' | 'Monitoring';

// Status types for reports
export type ReportStatus = 'Draft' | 'Published' | 'Archived';

// Report types
export type ReportType = 'Competitive Analysis' | 'Market Research' | 'Performance' | 'Custom' | 'Bulk Analysis' | 'Component Analysis' | 'Landing Page Analysis';

// Analysis types
export type AnalysisType = 'bulk-ads' | 'component-specific' | 'landing-page-full';

// Component analysis aspects
export type ComponentAnalysisAspect = 'hook' | 'cta' | 'problem-solution' | 'social-proof' | 'visual-elements' | 'messaging';

/**
 * Competitor interface representing a business competitor
 * @property googleAdvertiserId - Google Ads Advertiser ID in format "AR-XXXXXXXXXX" (10 digits)
 * @property domain - Normalized domain without protocol (e.g., "example.com")
 * @property targetCountries - Array of ISO 3166-1 alpha-2 country codes
 * @property targetLanguages - Array of ISO 639-1 language codes
 * @property niche - Specific niche or vertical the competitor operates in
 * @property industry - Broad industry category
 * @property lastAnalysisDate - ISO date string of the last time an analysis was run for this competitor
 * @property isMonitoring - Boolean flag indicating if active monitoring is enabled for this competitor
 */
export interface Competitor {
  id: string;
  name: string;
  website: string;
  domain: string;
  status: CompetitorStatus;
  googleAdvertiserId: string;
  targetCountries: string[];
  targetLanguages: string[];
  niche: string;
  industry: string;
  lastAnalysisDate?: string;
  isMonitoring: boolean;
}

/**
 * Ad filter options for bulk analysis
 */
export interface AdFilterOptions {
  regions?: string[]; // ISO country codes
  impressionsMin?: number;
  impressionsMax?: number;
  dateRangeStart?: string; // ISO date string
  dateRangeEnd?: string; // ISO date string
  activityLengthDays?: number; // Minimum days ad has been active
}

/**
 * Analysis request interface
 * @property adIds - Array of ad IDs to analyze. Should always be populated for all analysis types.
 *   - For bulk-ads: IDs of ads with full analysis (both video + landing page)
 *   - For component-specific: IDs of ads with video analysis
 *   - For landing-page-full: IDs of ads associated with the selected landing page URL
 */
export interface AnalysisRequest {
  competitorId: string;
  competitorName: string;
  analysisType: AnalysisType;
  filters?: AdFilterOptions;
  aspects?: ComponentAnalysisAspect[]; // For component analysis
  adIds?: string[]; // For specific ad selection - should always be populated
  landingPageUrl?: string; // For landing page analysis
}

/**
 * Bulk analysis result structure
 * Used for bulk-ads analysis type
 */
export interface BulkAnalysisResult {
  patterns: Array<{
    name: string;
    description: string;
    frequency: number;
    examples: string[];
  }>;
  themes: Array<{
    name: string;
    description: string;
    adsCount: number;
  }>;
  strategyEvolution?: {
    description: string;
    timeline: Array<{
      period: string;
      changes: string[];
    }>;
  };
  recommendations: string[];
  keyInsights: string[];
  metrics?: {
    totalAdsAnalyzed: number;
    dateRange: string;
    regionsAnalyzed: string[];
  };
}

/**
 * Component analysis result structure
 * Used for component-specific analysis type
 */
export interface ComponentAnalysisResult {
  aspect: ComponentAnalysisAspect;
  aspectInsights: Array<{
    insight: string;
    strength: string;
    relevance: string;
  }>;
  bestExamples?: Array<{
    adId: string;
    adTitle: string;
    example: string;
    whyItWorks: string;
  }>;
  weaknesses?: Array<{
    issue: string;
    impact: string;
    suggestion: string;
  }>;
  recommendations: string[];
  metrics?: {
    totalAdsAnalyzed: number;
    aspectCoverage: string;
    averageEffectiveness: string;
  };
}

/**
 * Report metadata structure
 */
export interface ReportMetadata {
  analysisModel?: string;
  processingTime?: number;
  adCount?: number;
  [key: string]: string | number | boolean | undefined;
}

/**
 * Union type for all possible analysis results
 */
export type AnalysisResults =
  | BulkAnalysisResult
  | ComponentAnalysisResult
  | LandingPageAnalysisResult
  | VideoAnalysisResult
  | Record<string, unknown>;

/**
 * Report interface representing an analytical report
 * Reports now link to specific ads through the reportAds junction table.
 * Use the reports API with the report ID to retrieve associated ad IDs.
 */
export interface Report {
  id: string;
  name: string;
  date: string; // ISO date string format
  type: ReportType;
  status: ReportStatus;
  competitorId?: string;
  competitorName?: string;
  analysisType?: AnalysisType;
  filters?: AdFilterOptions;
  results?: AnalysisResults; // JSON object containing analysis results
  insights?: string[]; // Array of key insights
  metadata?: ReportMetadata; // Additional metadata
  adIds?: string[]; // Array of ad IDs analyzed in this report (populated by API)
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Analysis report with full details
 */
export interface AnalysisReport extends Report {
  results: AnalysisResults; // Required for analysis reports
  insights: string[];
}

/**
 * Generic table column definition
 */
export interface TableColumn<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

/**
 * Sort configuration for table sorting
 */
export interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

/**
 * Filter configuration for table filtering
 */
export interface FilterConfig {
  search: string;
  status?: string;
  type?: string;
}

/**
 * Pagination configuration
 */
export interface PaginationConfig {
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
}

// Ad platform types
export type AdPlatform = 'Google Search' | 'Google Display' | 'YouTube' | 'Facebook' | 'Instagram' | 'LinkedIn';

// Ad status types
export type AdStatus = 'Active' | 'Paused' | 'Removed';

// Trend direction types
export type TrendDirection = 'up' | 'down' | 'stable';

// Analysis task status types
export type AnalysisTaskStatus = 'pending' | 'running' | 'completed' | 'failed';

// Analysis task type
export type AnalysisTaskType = 'full-scan' | 'keyword-analysis' | 'creative-analysis' | 'strategy-review';

/**
 * Impressions range as returned by Apify
 */
export interface ApifyImpressions {
  lowerBound: number;
  upperBound: number;
}

/**
 * Platform/surface serving statistics
 */
export interface ApifySurfaceServingStat {
  surfaceCode: string; // e.g., "SEARCH", "YOUTUBE"
  surfaceName: string; // e.g., "Google Search", "YouTube"
  impressions: ApifyImpressions;
}

/**
 * Regional statistics for an ad creative
 */
export interface ApifyRegionStat {
  regionCode: string; // ISO country code (e.g., "FR", "BE")
  regionName: string; // Full region name (e.g., "France", "Belgium")
  firstShown?: string; // Date in YYYY-MM-DD format - Optional
  lastShown?: string; // Date in YYYY-MM-DD format - Optional
  impressions?: ApifyImpressions; // Optional - may be missing for some creatives (especially video ads)
  surfaceServingStats?: ApifySurfaceServingStat[]; // Optional - may be missing
}

/**
 * Ad variation with different copy and creative elements
 */
export interface ApifyVariation {
  clickUrl?: string; // Landing page URL (optional for IMAGE ads)
  description?: string; // Ad description text (optional for IMAGE ads)
  logoUri?: string; // Base64-encoded PNG data URI (fallback if previewUrl unavailable)
  headline?: string; // Ad headline text (optional for IMAGE ads)
  videoUrl?: string; // YouTube video URL for VIDEO format ads
  imageUrl?: string; // Direct image URL for IMAGE format ads from Google TPC
  body?: string; // Alternative to description field
  cta?: string; // Call-to-action text
}

/**
 * @deprecated This interface is now a backward-compatible view over the normalized schema.
 *
 * Ad interface representing a detected advertisement
 *
 * MIGRATION NOTES:
 * - This interface is maintained for backward compatibility during the migration to normalized schema
 * - Internally, data is stored in ad_creatives, ad_variations, and ad_region_stats tables
 * - The `variations` array is now ALWAYS populated (not optional in practice)
 * - The `regionStats` array is now ALWAYS populated (not optional in practice)
 * - API endpoints transform data from normalized schema to this format automatically
 *
 * MIGRATION PATH:
 * - For new code, prefer using `CreativeWithDetails` type from normalized schema
 * - To migrate existing code:
 *   1. Replace `Ad` with `CreativeWithDetails`
 *   2. Replace `title` with `variations[0]?.headline`
 *   3. Replace `description` with `variations[0]?.description`
 *   4. Replace `regionStats` with `latestRegionStats`
 *   5. Use `variations` array to display all ad copy variants
 *
 * @see CreativeWithDetails - The normalized schema equivalent
 */
export interface Ad {
  id: string;
  competitorId: string;
  title: string; // Populated from first variation's headline
  description: string; // Populated from first variation's description
  platform: AdPlatform;
  imageUrl?: string; // For IMAGE ads: first variation's imageUrl (Google CDN), fallback to previewUrl. For TEXT ads: always previewUrl. For VIDEO: YouTube thumbnail
  detectedDate: string; // ISO date string
  firstSeenDate: string; // ISO date string
  lastSeenDate: string; // ISO date string
  status: AdStatus;
  adType: string; // e.g., "text", "video", "image", "carousel"
  targetKeywords?: string[]; // Populated from first variation
  clickThroughUrl?: string; // Populated from first variation
  previewUrl?: string; // Apify preview URL (requires auth), used as fallback if variation imageUrl not available
  videoUrl?: string; // YouTube video URL for video ads (e.g., https://www.youtube.com/watch?v=VIDEO_ID)
  impressionsLowerBound?: number; // Lower bound of impression range
  impressionsUpperBound?: number; // Upper bound of impression range
  views?: number; // YouTube view count for video ads
  regions?: string[]; // ISO country codes where ad is shown
  variations?: ApifyVariation[]; // NOW ALWAYS POPULATED - All variations for this creative
  regionStats?: ApifyRegionStat[]; // NOW ALWAYS POPULATED - All region stats for this creative
}

/**
 * ========================================
 * NEW NORMALIZED SCHEMA TYPES
 * ========================================
 */

/**
 * Creative entity (parent) - NEW SCHEMA
 * Represents a unique ad creative from Apify
 */
export interface Creative {
  id: string; // Apify creative ID (e.g., "CR10435096316668280833")
  competitorId: string;
  advertiserId: string; // Apify advertiser ID
  advertiserName: string;
  format: 'TEXT' | 'IMAGE' | 'VIDEO'; // Ad format
  platform: AdPlatform;
  previewUrl: string;
  videoUrl?: string;
  adType: string; // Mapped ad type: text, image, video
  firstSeenDate: string; // ISO date - earliest detection across all regions
  lastSeenDate: string; // ISO date - most recent detection across all regions
  detectedDate: string; // ISO date - when first scraped by us
  status: AdStatus;
  impressionsLowerBound?: number;
  impressionsUpperBound?: number;
  views?: number; // YouTube view count for video ads
  regions: string[]; // Array of region codes where ad is shown
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Variation entity (child) - NEW SCHEMA
 * Represents ad copy variations for each creative
 */
export interface Variation {
  id: string; // Composite: ${creativeId}-${hash}
  creativeId: string;
  headline: string;
  description: string;
  clickThroughUrl?: string;
  imageUrl?: string;
  targetKeywords?: string[];
  firstSeenDate: string;
  lastSeenDate: string;
  status: AdStatus;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Region stat entity (time-series) - NEW SCHEMA
 * Stores regional impression statistics with historical tracking
 */
export interface RegionStat {
  id: string;
  creativeId: string;
  regionCode: string; // ISO country code (FR, BE, US, etc.)
  regionName: string;
  firstShown: string;
  lastShown: string;
  impressionsLowerBound?: number;
  impressionsUpperBound?: number;
  snapshotDate: string; // Date when this snapshot was taken
  surfaceStats?: string; // JSON string of ApifySurfaceServingStat[]
  createdAt?: string;
}

/**
 * Aggregated view for UI (backward compatible) - NEW SCHEMA
 * Combines creative with its variations and latest region stats
 */
export interface CreativeWithDetails extends Creative {
  variations: Variation[];
  latestRegionStats: RegionStat[];
}

/**
 * Scan parameters for ad analysis
 */
export interface ScanParameters {
  dateRangeStart?: string; // ISO date string
  dateRangeEnd?: string; // ISO date string
  keywords?: string[];
  platforms?: AdPlatform[];
  adTypes?: string[];
}

/**
 * Analysis task for tracking AI-driven competitor analysis
 */
export interface AnalysisTask {
  id: string;
  competitorId: string;
  type: AnalysisTaskType;
  status: AnalysisTaskStatus;
  parameters: ScanParameters;
  startDate: string; // ISO date string
  endDate?: string; // ISO date string
  progress: number; // 0-100
  results?: string; // JSON string or text summary
  errorMessage?: string;
}

/**
 * Ad insight representing metrics and trends
 */
export interface AdInsight {
  id: string;
  competitorId: string;
  metricName: string;
  value: number;
  previousValue: number;
  trend: TrendDirection;
  period: string; // e.g., "last-7-days", "last-30-days", "Q4-2024"
  category: string; // e.g., "frequency", "messaging", "budget", "strategy"
}

/**
 * Ad format type for Google Ads
 */
export type AdFormat = 'TEXT' | 'IMAGE' | 'VIDEO';

/**
 * Request parameters for scraping Google Ads via Apify
 */
export interface ScrapeGoogleAdsRequest {
  googleAdvertiserId: string; // Google Advertiser ID (e.g., "AR07273534039263281153")
  startDate?: string; // Optional start date in YYYY-MM-DD format
  endDate?: string; // Optional end date in YYYY-MM-DD format
  region?: string; // Optional ISO country code (e.g., "FR", "BE", "US")
  resultsLimit?: number; // Optional limit on number of results (default: 10, max: 30)
  formats?: AdFormat[]; // Optional array of ad formats to scrape (default: ['TEXT'])
}

/**
 * Response from Google Ads scraping API
 */
export interface ScrapeGoogleAdsResponse {
  success: boolean;
  ads: Ad[];
  totalCount: number;
  stats?: {
    successfulCreatives: number;
    failedCreatives: number;
    totalVariations: number;
    totalRegionStats: number;
    errors?: Array<{ creativeId: string; error: string }>;
  };
  errorMessage?: string;
}

/**
 * Video analysis result from the video-analysis-advanced Mastra tool
 * Used for AI-powered marketing analysis of video advertisements with enhanced structural breakdown
 */
export interface VideoAnalysisResult {
  // Existing fields
  summary: string; // Detailed summary of the video content (minimum 50 chars)
  key_messages: string[]; // All main messages, benefits, and selling points
  visual_elements: string[]; // Detailed description of all visual elements, scenes, people, objects
  text_on_screen: string[]; // Every single text displayed in the video
  call_to_action?: string; // All CTAs with exact wording
  target_audience: string; // Detailed analysis of target audience
  emotional_tone: string; // Nuanced description of mood and tone
  marketing_insights: string; // In-depth analysis of marketing strategies
  competitive_advantages: string; // What makes this video/ad unique
  duration?: string; // Exact video duration in seconds
  brand_elements: string[]; // All brand elements: logos, colors, slogans

  // Hook analysis fields
  hook_type: string; // Type of hook used (e.g., "Question", "Shocking Promise", "Pattern Interrupt", "Problem Statement", "Curiosity Gap")
  hook_score: number; // Hook effectiveness score from 1-10
  hook_analysis: string; // Detailed analysis of the hook's effectiveness and technique
  hook_duration: string; // Duration of hook in seconds (e.g., "3-5 seconds")

  // Problem/solution fields
  problem_presented: boolean; // Whether a problem is explicitly presented
  problem_timestamp?: string; // Approximate timestamp when problem is introduced (e.g., "0:05-0:15")
  problem_description?: string; // Description of the problem/pain point presented
  solution_timestamp?: string; // Approximate timestamp when solution/product is introduced (e.g., "0:15-0:30")
  solution_description?: string; // Description of how the product/solution is presented

  // Social proof and demonstration fields
  has_demonstration: boolean; // Whether product demo is included
  demonstration_details?: string; // Description of product demonstration if present
  has_testimonials: boolean; // Whether customer testimonials are included
  testimonial_details?: string; // Description of testimonials/social proof if present
  social_proof_elements: string[]; // Array of social proof elements (e.g., "customer count", "star ratings", "expert endorsement")

  // CTA fields
  cta_verbal?: string; // Verbal call to action (spoken in video)
  cta_visual?: string; // Visual call to action (text on screen, buttons)
  cta_timestamp?: string; // Approximate timestamp of CTA (e.g., "0:55-1:00")
  cta_urgency: string; // Level of urgency in CTA ("High", "Medium", "Low")

  // Enhanced semantic analysis
  pain_points: string[]; // Array of specific pain points mentioned (e.g., "wasting time", "losing money", "feeling overwhelmed")
  value_propositions: string[]; // Array of value propositions/benefits promised
  sentiment_analysis: string; // Overall sentiment ("Urgent", "Educational", "Entertaining", "Inspirational", "Reassuring", "Authoritative")
  tone_evolution?: string; // How the tone evolves throughout the video

  // Video characteristics
  video_type: string; // Type of video production (e.g., "Face-to-Camera", "2D Animation", "3D Animation", "UGC", "Stock Footage", "Screen Recording", "Hybrid")
  pacing: string; // Video pacing ("Fast", "Medium", "Slow")
  scene_changes: number; // Approximate number of scene changes/cuts
  text_overlay: boolean; // Whether text overlays are used extensively
  subtitles_present: boolean; // Whether subtitles/captions are present
  graphic_elements: string[]; // Array of graphic elements used (e.g., "arrows", "circles", "icons", "progress bars")
}

/**
 * Landing page analysis result from the firecrawl-landing-page-analysis Mastra tool
 * Used for extracting structured marketing data from ad landing pages
 */
export interface LandingPageAnalysisResult {
  promotions?: Array<{
    title: string;
    description: string;
    discount?: string;
    validUntil?: string;
    code?: string;
  }>;
  valueProposition: {
    headline: string;
    subheadline?: string;
    uniqueSellingPoints: string[];
    guarantees?: string[];
  };
  products?: Array<{
    name: string;
    description?: string;
    price?: string;
    category?: string;
    isNew?: boolean;
  }>;
  socialProof?: {
    testimonials?: Array<{
      author: string;
      content: string;
      rating?: number;
    }>;
    customerCount?: string;
    trustedByLogos?: string[];
    certifications?: string[];
  };
  callsToAction: Array<{
    text: string;
    type: 'primary' | 'secondary' | 'trial' | 'demo' | 'contact';
    url?: string;
  }>;
  contactInfo?: {
    email?: string;
    phone?: string;
    address?: string;
    supportHours?: string;
  };
}

/**
 * Extended AdInsight with optional AI analysis
 */
export interface AdInsightWithAnalysis extends AdInsight {
  aiAnalysis?: VideoAnalysisResult;
  landingPageAnalysis?: LandingPageAnalysisResult;
  imageAnalysis?: ImageAdAnalysisResult;
  textAnalysis?: TextAdAnalysisResult;
}

/**
 * Image ad analysis result from AI-powered image analysis
 * Used for analyzing visual and text elements in image advertisements
 */
export interface ImageAdAnalysisResult {
  text_extracted: string[]; // All text found in the image
  visual_description: string; // Description of visual elements
  marketing_analysis: string; // Analysis of marketing strategy and effectiveness
  brand_elements: string[]; // Brand colors, logos, visual identity elements
  call_to_action: string; // Main CTA from the image
  target_audience: string; // Inferred target audience based on visuals and text
  emotional_tone: string; // Emotional appeal and tone of the image
  competitive_insights: string; // Competitive advantages or unique aspects
}

/**
 * Text ad analysis result from AI-powered text analysis
 * Used for analyzing copy and messaging in text advertisements
 */
export interface TextAdAnalysisResult {
  headline_analysis: string; // Analysis of headline effectiveness
  description_analysis: string; // Analysis of description/body copy
  value_propositions: string[]; // Key value propositions identified
  pain_points: string[]; // Pain points addressed
  call_to_action: string; // CTA analysis and effectiveness
  target_audience: string; // Target audience based on language and messaging
  emotional_tone: string; // Emotional appeal of the copy
  competitive_advantages: string[]; // Unique selling points vs competitors
  marketing_insights: string; // Overall marketing strategy insights
  keywords_used: string[]; // Key marketing/SEO keywords identified
}
