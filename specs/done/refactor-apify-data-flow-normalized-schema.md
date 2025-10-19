# Chore: Refactor Apify Google Ads Data Flow with Normalized Database Schema

## Chore Description

Refactor the data pipeline from the Apify Google Ads scraper to implement a normalized database schema that eliminates data duplication, enables proper deduplication across scraping runs, supports historical tracking, and provides efficient querying for time-series data.

### Current Problems

1. **Data Model Issues:**
   - Apify returns "creatives" where each creative has multiple "variations" (different ad copy/headlines)
   - Currently: We create one Ad record per variation, but store the ENTIRE variations array on each Ad
   - Result: Massive data duplication - a creative with 4 variations stores 4x4=16 variation objects

2. **No Deduplication:**
   - When scraping the same competitor multiple times, we create duplicate ads
   - No clear upsert strategy based on Apify's creative/variation IDs
   - The upsert function checks by ad.id but uses compound IDs like `${creativeId}-v${index}`
   - Index-based IDs break when variations are reordered or added/removed

3. **Missing Historical Data:**
   - 37 existing ads lack the new `variations` and `regionStats` fields
   - Mixed data states make querying and displaying data inconsistent

4. **Impression Data Limitations:**
   - Regional impression data stored as denormalized JSON
   - No time-series tracking of impression changes over time
   - Cannot efficiently query "ads with increasing impressions in France"

## Relevant Files

### Existing Files to Modify

- **`src/lib/db/schema.ts`** (lines 36-70)
  - Current ads table with denormalized structure
  - Needs redesign to support normalized schema with separate tables for creatives, variations, and regional stats

- **`src/lib/dashboard/apify-transformer.ts`** (lines 164-301)
  - Currently creates one Ad per variation with full duplication
  - Needs refactor to transform into normalized structure (creative → variations → region stats)

- **`src/lib/db/repositories/ads.ts`** (entire file)
  - Basic CRUD operations with simple upsert by ID
  - Needs enhanced methods for deduplication, historical tracking, and complex queries

- **`src/app/api/scrape-google-ads/route.ts`** (lines 202-226)
  - Currently saves transformed ads directly with nanoid() IDs
  - Needs transaction-based approach to save creatives, variations, and regional stats atomically

- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** (entire file)
  - Displays ads with filters for platform, status, date range
  - May need adjustments to work with new data structure

- **`src/lib/dashboard/types.ts`** (lines 143-166)
  - Ad interface with optional variations and regionStats
  - Needs updates to reflect new normalized data model

### New Files to Create

#### Migrations

- **`drizzle/0003_normalize_ad_creatives.sql`**
  - New migration to create `ad_creatives`, `ad_variations`, and `ad_region_stats` tables
  - Migrate existing 37 ads to new structure

#### Repository Files

- **`src/lib/db/repositories/ad-creatives.ts`**
  - Repository for managing ad creatives (parent entities)
  - Methods: upsertCreative, getByCompetitorId, getByCreativeId, findDuplicates

- **`src/lib/db/repositories/ad-variations.ts`**
  - Repository for managing ad variations (child entities)
  - Methods: upsertVariation, getByCreativeId, getBatch

- **`src/lib/db/repositories/ad-region-stats.ts`**
  - Repository for managing regional impression statistics
  - Methods: upsertRegionStats, getHistoricalStats, getByCreativeId

#### Migration Scripts

- **`scripts/migrate-existing-ads.ts`**
  - One-time script to migrate 37 existing ads to new structure
  - Extracts creative ID, splits variations, preserves region stats

## Step by Step Tasks

IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Design Normalized Database Schema

Create new tables to replace the denormalized `ads` table structure:

#### 1.1 Define `ad_creatives` Table
- **Purpose:** Store unique ad creatives (parent entity from Apify)
- **Columns:**
  - `id` (text, PK): Apify creative ID (e.g., "CR10435096316668280833")
  - `competitor_id` (text, FK): References competitors.id
  - `advertiser_id` (text): Apify advertiser ID
  - `advertiser_name` (text): Advertiser name from Apify
  - `format` (text): Ad format (TEXT, IMAGE, VIDEO)
  - `platform` (text): Primary platform (YouTube, Google Search, etc.)
  - `preview_url` (text): URL to ad preview
  - `video_url` (text, nullable): YouTube video URL for VIDEO ads
  - `ad_type` (text): Mapped ad type (text, image, video)
  - `first_seen_date` (text): ISO date - earliest detection across all regions
  - `last_seen_date` (text): ISO date - most recent detection across all regions
  - `detected_date` (text): ISO date - when first scraped by us
  - `status` (text): Active, Paused, Removed
  - `impressions_lower_bound` (integer): Total impressions lower bound
  - `impressions_upper_bound` (integer): Total impressions upper bound
  - `regions` (text, JSON): Array of region codes where ad is shown
  - `created_at` (text): Timestamp
  - `updated_at` (text): Timestamp
- **Indexes:**
  - `ad_creatives_competitor_id_idx` on `competitor_id`
  - `ad_creatives_platform_idx` on `platform`
  - `ad_creatives_status_idx` on `status`
  - `ad_creatives_detected_date_idx` on `detected_date`
  - `ad_creatives_advertiser_id_idx` on `advertiser_id` (for deduplication)

#### 1.2 Define `ad_variations` Table
- **Purpose:** Store ad copy variations for each creative
- **Columns:**
  - `id` (text, PK): Composite key: `${creative_id}-${variation_hash}` (hash of headline+description for stable IDs)
  - `creative_id` (text, FK): References ad_creatives.id
  - `headline` (text): Ad headline text
  - `description` (text): Ad description text
  - `click_through_url` (text): Landing page URL
  - `image_url` (text, nullable): Thumbnail or logo URL
  - `target_keywords` (text, JSON, nullable): Array of keywords
  - `first_seen_date` (text): When this variation was first detected
  - `last_seen_date` (text): When this variation was last seen
  - `status` (text): Active, Paused, Removed
  - `created_at` (text): Timestamp
  - `updated_at` (text): Timestamp
- **Indexes:**
  - `ad_variations_creative_id_idx` on `creative_id`
  - `ad_variations_status_idx` on `status`
- **Unique Constraint:** `(creative_id, headline, description)` to prevent duplicates

#### 1.3 Define `ad_region_stats` Table (Time-Series Data)
- **Purpose:** Store regional impression statistics with historical tracking
- **Columns:**
  - `id` (text, PK): Generated nanoid
  - `creative_id` (text, FK): References ad_creatives.id
  - `region_code` (text): ISO country code (FR, BE, US, etc.)
  - `region_name` (text): Full region name
  - `first_shown` (text): Date in YYYY-MM-DD format
  - `last_shown` (text): Date in YYYY-MM-DD format
  - `impressions_lower_bound` (integer, nullable): Total impressions lower bound
  - `impressions_upper_bound` (integer, nullable): Total impressions upper bound
  - `snapshot_date` (text): Date when this snapshot was taken (ISO string)
  - `surface_stats` (text, JSON, nullable): Array of ApifySurfaceServingStat
  - `created_at` (text): Timestamp
- **Indexes:**
  - `ad_region_stats_creative_id_idx` on `creative_id`
  - `ad_region_stats_region_code_idx` on `region_code`
  - `ad_region_stats_snapshot_date_idx` on `snapshot_date`
  - Composite index on `(creative_id, region_code, snapshot_date)` for time-series queries

#### 1.4 Update Schema File
- Update `src/lib/db/schema.ts` with new table definitions
- Keep existing `ads` table temporarily for backward compatibility during migration
- Add type exports for new tables (Creative, NewCreative, Variation, NewVariation, RegionStat, NewRegionStat)
- Mark old `ads` table as deprecated with comment

### Step 2: Create Database Migration

#### 2.1 Generate Migration File
- Run `pnpm db:generate` to create migration file `drizzle/0003_normalize_ad_creatives.sql`
- Review generated SQL for correctness
- Ensure foreign key constraints are properly defined

#### 2.2 Apply Migration
- Run `pnpm db:push` to apply migration to development database
- Verify tables created successfully with `sqlite3 dev.db ".schema ad_creatives"`
- Confirm indexes exist

### Step 3: Create New Repository Modules

#### 3.1 Create `src/lib/db/repositories/ad-creatives.ts`

Key methods to implement:

```typescript
/**
 * Upsert a creative by Apify creative ID
 * Updates if exists, creates if new
 */
export const upsertCreative = async (data: NewCreative): Promise<Creative>

/**
 * Get creatives by competitor ID
 * Used for displaying ads timeline
 */
export const getByCompetitorId = async (competitorId: string): Promise<Creative[]>

/**
 * Get a creative by Apify creative ID
 * Used for deduplication
 */
export const getByCreativeId = async (creativeId: string): Promise<Creative | undefined>

/**
 * Find potential duplicates based on advertiser ID and content hash
 * Used for detecting similar creatives
 */
export const findDuplicates = async (advertiserId: string, format: string): Promise<Creative[]>

/**
 * Update creative status (Active → Paused → Removed)
 */
export const updateStatus = async (creativeId: string, status: string): Promise<Creative | undefined>
```

#### 3.2 Create `src/lib/db/repositories/ad-variations.ts`

Key methods to implement:

```typescript
/**
 * Upsert a variation by composite ID (creative_id + variation_hash)
 */
export const upsertVariation = async (data: NewVariation): Promise<Variation>

/**
 * Get all variations for a creative
 */
export const getByCreativeId = async (creativeId: string): Promise<Variation[]>

/**
 * Batch upsert variations for a creative
 * More efficient than individual upserts
 */
export const upsertBatch = async (creativeId: string, variations: NewVariation[]): Promise<Variation[]>

/**
 * Mark variations as removed if not present in latest scrape
 */
export const markRemovedVariations = async (creativeId: string, activeVariationIds: string[]): Promise<void>
```

#### 3.3 Create `src/lib/db/repositories/ad-region-stats.ts`

Key methods to implement:

```typescript
/**
 * Upsert region stats for a creative
 * Creates new snapshot for time-series tracking
 */
export const upsertRegionStats = async (data: NewRegionStat): Promise<RegionStat>

/**
 * Get latest region stats for a creative
 */
export const getLatestByCreativeId = async (creativeId: string): Promise<RegionStat[]>

/**
 * Get historical stats for time-series analysis
 */
export const getHistoricalStats = async (
  creativeId: string,
  regionCode: string,
  startDate: string,
  endDate: string
): Promise<RegionStat[]>

/**
 * Batch insert region stats snapshots
 */
export const insertBatch = async (stats: NewRegionStat[]): Promise<RegionStat[]>
```

### Step 4: Refactor Data Transformation Pipeline

#### 4.1 Update `src/lib/dashboard/apify-transformer.ts`

Refactor transformation logic:

**OLD APPROACH:**
- `transformApifyCreativeToAds()` → returns `Ad[]` (one per variation with full duplication)

**NEW APPROACH:**
- `transformApifyCreative()` → returns structured object:
  ```typescript
  {
    creative: NewCreative,
    variations: NewVariation[],
    regionStats: NewRegionStat[]
  }
  ```

**Key Changes:**
- Generate stable variation IDs using content hash (headline + description)
  - Use a simple hash function like `cyrb53` or `crypto.createHash('sha256')`
  - Format: `${creativeId}-${shortHash}` (e.g., "CR123-a7f3d2")
- Extract creative-level fields (format, platform, previewUrl, etc.)
- Map each variation to separate object with own fields
- Create region stat snapshots with current timestamp
- Remove duplication of variations/regionStats arrays

#### 4.2 Create Utility Functions

In `src/lib/dashboard/utils.ts` or new file `src/lib/dashboard/creative-utils.ts`:

```typescript
/**
 * Generate stable hash for ad variation content
 * Used to create consistent IDs across scraping runs
 */
export function generateVariationHash(headline: string, description: string): string

/**
 * Check if two variations are semantically the same
 * Allows for minor differences (whitespace, punctuation)
 */
export function areVariationsEqual(v1: ApifyVariation, v2: ApifyVariation): boolean
```

### Step 5: Update API Route for Transactional Saves

#### 5.1 Refactor `src/app/api/scrape-google-ads/route.ts`

**Current Logic (lines 202-226):**
- Transform Apify items to Ad[] array
- Save all ads with `adsRepository.createMany()`
- No deduplication, no transaction

**New Logic:**
```typescript
// After fetching Apify data (line 144)
const transformedData = items.map(item =>
  transformApifyCreative(item as ApifyCreative, validatedData.competitorId)
);

// Process each creative in transaction
for (const { creative, variations, regionStats } of transformedData) {
  // 1. Upsert creative (deduplicate by creative.id)
  const savedCreative = await creativesRepository.upsertCreative(creative);

  // 2. Upsert variations (deduplicate by composite key)
  const savedVariations = await variationsRepository.upsertBatch(
    savedCreative.id,
    variations
  );

  // 3. Insert region stats snapshot (always new record for time-series)
  const snapshotDate = new Date().toISOString();
  const statsWithSnapshot = regionStats.map(stat => ({
    ...stat,
    snapshot_date: snapshotDate
  }));
  await regionStatsRepository.insertBatch(statsWithSnapshot);

  // 4. Mark old variations as removed if not present
  const activeVariationIds = savedVariations.map(v => v.id);
  await variationsRepository.markRemovedVariations(savedCreative.id, activeVariationIds);
}
```

**Transaction Wrapper:**
- Wrap the entire loop in Drizzle transaction for atomicity
- If any step fails, rollback all changes
- Use `db.transaction()` from Drizzle ORM

#### 5.2 Update Response Format
- Return count of creatives, variations, and region stats saved
- Include deduplication statistics (new vs updated)

### Step 6: Migrate Existing 37 Ads

#### 6.1 Create Migration Script `scripts/migrate-existing-ads.ts`

**Purpose:** One-time script to migrate existing ads to new schema

**Logic:**
```typescript
import { db } from '@/lib/db/client';
import { ads } from '@/lib/db/schema';
import * as creativesRepo from '@/lib/db/repositories/ad-creatives';
import * as variationsRepo from '@/lib/db/repositories/ad-variations';
import * as regionStatsRepo from '@/lib/db/repositories/ad-region-stats';

async function migrateExistingAds() {
  // 1. Fetch all 37 existing ads
  const existingAds = await db.select().from(ads);

  console.log(`Migrating ${existingAds.length} existing ads...`);

  // 2. Group ads by creative ID (extract from compound ID)
  const creativeGroups = new Map<string, typeof existingAds>();

  for (const ad of existingAds) {
    // Extract creative ID from compound ID (e.g., "CR123-v0" → "CR123")
    const creativeId = ad.id.split('-v')[0];

    if (!creativeGroups.has(creativeId)) {
      creativeGroups.set(creativeId, []);
    }
    creativeGroups.get(creativeId)!.push(ad);
  }

  // 3. Create creatives and variations
  let migratedCount = 0;

  for (const [creativeId, adGroup] of creativeGroups) {
    // Use first ad for creative-level data
    const firstAd = adGroup[0];

    // Create creative
    const creative = await creativesRepo.upsertCreative({
      id: creativeId,
      competitor_id: firstAd.competitorId,
      advertiser_id: firstAd.competitorId, // Fallback
      advertiser_name: '', // Not available in old data
      format: firstAd.adType.toUpperCase(),
      platform: firstAd.platform,
      preview_url: firstAd.previewUrl || '',
      video_url: firstAd.videoUrl,
      ad_type: firstAd.adType,
      first_seen_date: firstAd.firstSeenDate,
      last_seen_date: firstAd.lastSeenDate,
      detected_date: firstAd.detectedDate,
      status: firstAd.status,
      impressions_lower_bound: firstAd.impressionsLowerBound,
      impressions_upper_bound: firstAd.impressionsUpperBound,
      regions: firstAd.regions || [],
    });

    // Create variations from each ad in group
    for (const ad of adGroup) {
      const variationHash = generateVariationHash(ad.title, ad.description);

      await variationsRepo.upsertVariation({
        id: `${creativeId}-${variationHash}`,
        creative_id: creativeId,
        headline: ad.title,
        description: ad.description,
        click_through_url: ad.clickThroughUrl,
        image_url: ad.imageUrl,
        target_keywords: ad.targetKeywords || [],
        first_seen_date: ad.firstSeenDate,
        last_seen_date: ad.lastSeenDate,
        status: ad.status,
      });
    }

    // Create region stats if available
    if (firstAd.regionStats && Array.isArray(firstAd.regionStats)) {
      const stats = firstAd.regionStats.map(stat => ({
        creative_id: creativeId,
        region_code: stat.regionCode,
        region_name: stat.regionName,
        first_shown: stat.firstShown || firstAd.firstSeenDate,
        last_shown: stat.lastShown || firstAd.lastSeenDate,
        impressions_lower_bound: stat.impressions?.lowerBound,
        impressions_upper_bound: stat.impressions?.upperBound,
        snapshot_date: firstAd.createdAt, // Use original creation date
        surface_stats: JSON.stringify(stat.surfaceServingStats || []),
      }));

      await regionStatsRepo.insertBatch(stats);
    }

    migratedCount++;
  }

  console.log(`✅ Successfully migrated ${migratedCount} creatives`);
}

migrateExistingAds().catch(console.error);
```

#### 6.2 Run Migration Script
- Execute: `pnpm tsx scripts/migrate-existing-ads.ts`
- Verify migration success by checking new tables
- Confirm 37 ads transformed into normalized structure

#### 6.3 Archive Old Ads Table
- Do NOT drop the old `ads` table immediately
- Rename to `ads_deprecated` for safety
- Keep for 1-2 migration cycles in case rollback needed

### Step 7: Update Frontend Components

#### 7.1 Create Aggregation Utility

In `src/lib/db/repositories/ad-creatives.ts`, add:

```typescript
/**
 * Get creatives with their variations and latest region stats
 * Returns denormalized structure for UI consumption
 */
export const getCreativesWithDetails = async (
  competitorId: string
): Promise<CreativeWithDetails[]> => {
  // Join creatives + variations + latest region stats
  // Return flattened structure similar to old Ad type for backward compatibility
}

type CreativeWithDetails = Creative & {
  variations: Variation[];
  regionStats: RegionStat[];
};
```

#### 7.2 Update AdTimeline Component

In `src/components/dashboard/competitor-detail/AdTimeline.tsx`:

- Replace `ads` prop type from `Ad[]` to `CreativeWithDetails[]`
- Update filters to work with new structure
- Ensure AdCard receives correct data format
- Update pagination logic if needed

#### 7.3 Update AdCard Component

In `src/components/dashboard/competitor-detail/AdCard.tsx`:

- Verify it can handle creative with multiple variations
- Display variation count badge if > 1
- Update click handlers to pass creative data

#### 7.4 Update AdDetailDialog

In `src/components/dashboard/ads/AdDetailDialog.tsx`:

- Show all variations for a creative
- Display variation-specific fields (headline, description, CTA)
- Show regional stats in table/chart format
- Add variation switcher/tabs if multiple variations exist

### Step 8: Update Type Definitions

#### 8.1 Update `src/lib/dashboard/types.ts`

- Mark old `Ad` interface as deprecated
- Create new interfaces:
  ```typescript
  /**
   * Creative entity (parent)
   */
  export interface Creative {
    id: string; // Apify creative ID
    competitorId: string;
    advertiserId: string;
    advertiserName: string;
    format: 'TEXT' | 'IMAGE' | 'VIDEO';
    platform: AdPlatform;
    previewUrl: string;
    videoUrl?: string;
    adType: string;
    firstSeenDate: string;
    lastSeenDate: string;
    detectedDate: string;
    status: AdStatus;
    impressionsLowerBound?: number;
    impressionsUpperBound?: number;
    regions: string[];
  }

  /**
   * Variation entity (child)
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
  }

  /**
   * Region stat entity (time-series)
   */
  export interface RegionStat {
    id: string;
    creativeId: string;
    regionCode: string;
    regionName: string;
    firstShown?: string;
    lastShown?: string;
    impressionsLowerBound?: number;
    impressionsUpperBound?: number;
    snapshotDate: string;
    surfaceStats?: ApifySurfaceServingStat[];
  }

  /**
   * Aggregated view for UI (backward compatible)
   */
  export interface CreativeWithDetails extends Creative {
    variations: Variation[];
    latestRegionStats: RegionStat[];
  }
  ```

### Step 9: Testing and Validation

#### 9.1 Test Scraping Workflow
- Trigger Google Ads scrape for a test competitor
- Verify creatives, variations, and region stats saved correctly
- Check deduplication works (scrape same competitor twice)
- Confirm no duplicate creatives created

#### 9.2 Test UI Display
- Navigate to competitor detail page
- Verify ads timeline displays correctly
- Test filtering by platform, status, date range
- Open ad detail dialog and check variations display
- Verify regional stats chart renders

#### 9.3 Test Migration
- Run migration script on development database
- Verify 37 ads migrated successfully
- Check data integrity (no data loss)
- Confirm old ad IDs map to new creative IDs

#### 9.4 Test Historical Tracking
- Scrape same competitor multiple times over time
- Verify region stats snapshots created
- Query historical impression trends
- Ensure time-series queries perform well

### Step 10: Documentation and Cleanup

#### 10.1 Update README.md
- Document new database schema
- Add migration instructions
- Update architecture diagrams if present

#### 10.2 Add Code Comments
- Document deduplication algorithm in repositories
- Explain variation hash generation logic
- Add JSDoc comments to all public functions

#### 10.3 Create Migration Guide
- Document backward compatibility notes
- Provide rollback procedure if needed
- List breaking changes (if any)

## Validation Commands

Execute every command to validate the chore is complete with zero regressions.

- `pnpm db:generate` - Generate new migration files without errors
- `pnpm db:push` - Apply migrations to database successfully
- `pnpm tsc --noEmit` - Validate TypeScript types compile without errors
- `pnpm tsx scripts/migrate-existing-ads.ts` - Run migration script successfully
- `sqlite3 dev.db "SELECT COUNT(*) FROM ad_creatives"` - Verify creatives table populated
- `sqlite3 dev.db "SELECT COUNT(*) FROM ad_variations"` - Verify variations table populated
- `sqlite3 dev.db "SELECT COUNT(*) FROM ad_region_stats"` - Verify region stats table populated
- `pnpm dev` - Start development server without errors
- Navigate to `/dashboard/competitors/[id]` - Verify ads timeline loads correctly
- Trigger Google Ads scrape via UI - Verify scraping completes successfully
- `sqlite3 dev.db "SELECT id, status FROM ad_creatives WHERE status='Active'"` - Verify active creatives
- Scrape same competitor twice - Verify no duplicate creatives created (count should not double)

## Notes

### Deduplication Strategy

**Creative-Level Deduplication:**
- Use Apify `creativeId` as primary key
- If creative already exists, update `last_seen_date` and `status`
- Recalculate total impressions from region stats

**Variation-Level Deduplication:**
- Generate stable ID using content hash: `${creativeId}-${hash(headline+description)}`
- If variation exists (same headline + description), update `last_seen_date`
- If variation doesn't exist, insert as new variation
- Mark variations not present in latest scrape as "Removed" (soft delete)

**Region Stats - No Deduplication:**
- Always insert new snapshot with current timestamp
- Enable time-series analysis of impression changes
- Snapshots allow tracking impression trends over time

### Query Patterns Supported

1. **Get all active ads for competitor:**
   ```sql
   SELECT * FROM ad_creatives
   WHERE competitor_id = ? AND status = 'Active'
   ORDER BY detected_date DESC
   ```

2. **Get ads with variations:**
   ```sql
   SELECT c.*, v.* FROM ad_creatives c
   JOIN ad_variations v ON c.id = v.creative_id
   WHERE c.competitor_id = ?
   ```

3. **Get impression trends for region:**
   ```sql
   SELECT snapshot_date, impressions_lower_bound, impressions_upper_bound
   FROM ad_region_stats
   WHERE creative_id = ? AND region_code = ?
   ORDER BY snapshot_date DESC
   ```

4. **Find creatives with increasing impressions:**
   ```sql
   WITH latest AS (
     SELECT creative_id, impressions_lower_bound
     FROM ad_region_stats
     WHERE snapshot_date = (SELECT MAX(snapshot_date) FROM ad_region_stats)
   ),
   previous AS (
     SELECT creative_id, impressions_lower_bound
     FROM ad_region_stats
     WHERE snapshot_date = (SELECT MAX(snapshot_date) FROM ad_region_stats WHERE snapshot_date < ?)
   )
   SELECT l.creative_id FROM latest l
   JOIN previous p ON l.creative_id = p.creative_id
   WHERE l.impressions_lower_bound > p.impressions_lower_bound
   ```

### Performance Considerations

- **Indexes:** All foreign keys indexed for fast joins
- **Batch Operations:** Use batch upsert for variations (avoid N+1 queries)
- **Transaction Boundaries:** Wrap creative + variations + stats in single transaction
- **Query Optimization:** Use eager loading for related data (avoid N+1)

### Trade-offs

**Pros:**
- ✅ Eliminates data duplication (4x-10x storage savings)
- ✅ Proper deduplication across scraping runs
- ✅ Historical tracking of impression changes
- ✅ Efficient time-series queries
- ✅ Stable IDs based on content hash (survives variation reordering)

**Cons:**
- ❌ More complex queries (requires joins)
- ❌ Migration effort for existing 37 ads
- ❌ Slightly more complex API route logic
- ❌ Need to maintain backward compatibility during transition

### Rollback Plan

If issues arise:
1. Keep old `ads` table as `ads_deprecated`
2. Revert API route to use old repository
3. Frontend continues to work with old Ad type
4. New tables can be dropped without data loss
5. Full rollback possible within 1-2 release cycles

### Future Enhancements

- Add `ad_creative_history` table to track status changes
- Implement automated variation A/B testing insights
- Create aggregated views for common queries
- Add full-text search on variation headlines/descriptions
- Schedule background job to mark old ads as "Removed"
