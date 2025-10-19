# Bug: Foreign Key Constraint Failure in Report-Ads Junction Table

## Bug Description
When completing analysis from the `AdAnalysisPanel.tsx` component, the system fails to create reports with the error `SQLITE_CONSTRAINT_FOREIGNKEY: FOREIGN KEY constraint failed`. The error occurs when attempting to insert records into the `report_ads` junction table, which links reports to ads. The foreign key constraint fails because the API is trying to insert ad IDs that reference the deprecated `ads` table, but those IDs actually exist in the `ad_creatives` table (the new normalized schema).

**Symptoms:**
- Analysis completes successfully but report creation fails
- Error occurs at `src/lib/db/repositories/report-ads.ts:33`
- Foreign key constraint violation when inserting into `report_ads` table
- Ad IDs in the error log (e.g., `CR15318345369100746753`) are creative IDs, not deprecated ad IDs

**Expected Behavior:**
Reports should be created successfully with all analyzed ads properly linked through the `report_ads` junction table.

**Actual Behavior:**
Report creation fails with foreign key constraint error because the `report_ads` table references the deprecated `ads` table, but the ad IDs being passed are from the `ad_creatives` table.

## Problem Statement
The application has migrated from a legacy `ads` table to a normalized schema with `ad_creatives`, `ad_variations`, and `ad_region_stats` tables. However, the `report_ads` junction table still has a foreign key constraint pointing to the deprecated `ads` table instead of the new `ad_creatives` table. This causes foreign key violations when trying to link reports to ads, as the ad IDs returned by the ads repository facade are creative IDs from `ad_creatives`, not IDs from the deprecated `ads` table.

## Solution Statement
Update the `report_ads` schema and migration to reference the `ad_creatives` table instead of the deprecated `ads` table. This will align the foreign key constraint with the current normalized schema architecture and allow reports to properly link to ad creatives.

## Steps to Reproduce
1. Navigate to a competitor detail page
2. Open the Ad Analysis Panel
3. Select "Bulk Analysis", "Component Analysis", or "Landing Page Analysis"
4. Select one or more ads (which are actually ad creatives with IDs like `CR*`)
5. Start the analysis
6. Wait for analysis to complete
7. Observe foreign key constraint error in the console/logs
8. Check that the report was not created in the database

## Root Cause Analysis
The root cause is a **schema mismatch between the foreign key constraint and the actual data being inserted**:

1. **Schema Migration Context**: The application migrated from the deprecated `ads` table to a normalized schema:
   - Old: `ads` table (deprecated)
   - New: `ad_creatives` (parent), `ad_variations`, `ad_region_stats` (children)

2. **Schema Definition Error**: In `src/lib/db/schema.ts:305`, the `report_ads` table defines:
   ```typescript
   adId: text("ad_id")
     .notNull()
     .references(() => ads.id, { onDelete: "cascade" })
   ```
   This references the **deprecated** `ads` table.

3. **Migration Reflects Schema Error**: The migration `drizzle/0007_secret_solo.sql:7` creates:
   ```sql
   FOREIGN KEY (`ad_id`) REFERENCES `ads`(`id`) ON UPDATE no action ON DELETE cascade
   ```

4. **Data Flow Mismatch**:
   - `src/lib/db/repositories/ads.ts` is a facade that queries `ad_creatives` and returns creative IDs (e.g., `CR15318345369100746753`)
   - `src/app/api/analyze-ads/route.ts:186` collects these creative IDs: `const analyzedAdIds = ads.map(ad => ad.id);`
   - `src/lib/db/repositories/reports.ts:175` passes these creative IDs to `reportAdsRepository.linkAdsToReport(newReport.id, adIds)`
   - `src/lib/db/repositories/report-ads.ts:33` attempts to insert these creative IDs into `report_ads.ad_id`
   - **Constraint Violation**: SQLite rejects the insert because the IDs don't exist in the `ads` table (they exist in `ad_creatives`)

5. **Why It Fails Now**: The facade pattern works for reading/querying but breaks on foreign key constraints because:
   - The facade transforms `ad_creatives` data to legacy `Ad` format
   - The creative IDs are preserved as `ad.id`
   - These IDs are valid in `ad_creatives` but not in the deprecated `ads` table
   - Foreign key constraints enforce referential integrity at the database level, bypassing the facade

## Relevant Files
Use these files to fix the bug:

- **src/lib/db/schema.ts** (lines 296-318) - Contains the `reportAds` table schema definition with incorrect foreign key reference to deprecated `ads` table. Needs to be updated to reference `adCreatives.id` instead.

- **drizzle/0007_secret_solo.sql** - The migration file that created the `report_ads` table with the wrong foreign key constraint. A new migration needs to be created to fix this.

- **src/lib/db/repositories/report-ads.ts** - The repository that manages report-ad associations. No changes needed here, but we should verify it works correctly after the schema fix.

- **src/app/api/analyze-ads/route.ts** (line 186) - Where ad IDs are collected and passed to report creation. No changes needed, but we should verify the workflow after the fix.

- **src/lib/db/repositories/reports.ts** (line 175) - Where ads are linked to reports. No changes needed, but we should verify it works after the fix.

### New Files
- **drizzle/0008_fix_report_ads_foreign_key.sql** - New migration to drop and recreate the `report_ads` table with the correct foreign key reference to `ad_creatives`.

## Step by Step Tasks

### 1. Update the Database Schema Definition
- Open `src/lib/db/schema.ts`
- Locate the `reportAds` table definition (around line 296)
- Change the `adId` foreign key reference from `ads.id` to `adCreatives.id`
- Update the JSDoc comment to reflect that it links to ad creatives, not deprecated ads
- Ensure the cascade delete behavior is preserved

### 2. Generate New Database Migration
- Run `pnpm db:generate` to generate a new migration file
- This will create a new migration in the `drizzle/` directory
- The migration should contain SQL to recreate the `report_ads` table with the correct foreign key constraint

### 3. Review and Validate Migration
- Open the newly generated migration file in `drizzle/`
- Verify it drops the existing `report_ads` table
- Verify it recreates the table with foreign key pointing to `ad_creatives(id)` instead of `ads(id)`
- Ensure indexes are preserved (report_id, ad_id, and unique constraint)
- Ensure the `created_at` default value is correct

### 4. Apply Database Migration
- Run `pnpm db:push` to apply the migration to the local database
- Verify the migration completes without errors
- Check that the `report_ads` table now has the correct foreign key constraint

### 5. Verify Database Schema
- Run `pnpm db:studio` to open Drizzle Studio
- Navigate to the `report_ads` table
- Inspect the foreign key constraints
- Confirm `ad_id` now references `ad_creatives.id` instead of `ads.id`
- Close Drizzle Studio

### 6. Test Report Creation with Analysis
- Start the development server with `pnpm dev`
- Navigate to a competitor detail page in the browser
- Open the Ad Analysis Panel
- Trigger a bulk analysis with at least 3-5 ads selected
- Wait for the analysis to complete
- Verify the report is created successfully without foreign key errors
- Check the browser console and server logs for any errors

### 7. Verify Report-Ad Associations
- Run `pnpm db:studio` to open Drizzle Studio
- Navigate to the `report_ads` table
- Verify records exist linking the created report to the analyzed ads
- Check that the `ad_id` values match IDs in the `ad_creatives` table (e.g., `CR*` format)
- Navigate to the `reports` table and verify the report exists
- Close Drizzle Studio

### 8. Test Component Analysis
- Return to the competitor detail page
- Trigger a component analysis (e.g., "hook" aspect) with 2-3 ads
- Verify the report is created successfully
- Check the `report_ads` table has the correct associations
- Verify no foreign key constraint errors

### 9. Test Landing Page Analysis
- Return to the competitor detail page
- Trigger a landing page analysis with a valid landing page URL
- Verify the report is created successfully
- Check the `report_ads` table has the correct associations
- Verify no foreign key constraint errors

### 10. Verify Reports Page
- Navigate to `/dashboard/reports`
- Verify all created reports are displayed
- Click on a report to view details
- Verify the report data is correct and includes associated ads
- Confirm no errors in the console or logs

### 11. Run Validation Commands
- Execute all commands in the "Validation Commands" section below
- Verify all commands complete successfully without errors
- Document any issues found and address them before completing

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm db:generate` - Generate new migration with corrected foreign key constraint
- `pnpm db:push` - Apply migrations to update database schema
- `pnpm tsc --noEmit` - Verify TypeScript compilation succeeds with schema changes
- `pnpm lint` - Ensure code quality and no linting errors
- `pnpm db:studio` - Open Drizzle Studio to manually verify schema changes (visual inspection)
- `pnpm dev` - Start development server and test end-to-end report creation workflow through UI

## Notes

### Database Migration Strategy
- The fix requires a new migration to alter the foreign key constraint
- SQLite does not support `ALTER TABLE` to modify foreign keys directly
- The migration will need to:
  1. Create a new temporary table with the correct foreign key
  2. Copy existing data from `report_ads` to the temporary table (if data exists)
  3. Drop the old `report_ads` table
  4. Rename the temporary table to `report_ads`
  5. Recreate all indexes

### Data Preservation
- If the `report_ads` table already has data, ensure the migration preserves it
- Existing report-ad associations may reference deprecated ad IDs
- Consider adding a data validation step to check if existing `ad_id` values exist in `ad_creatives`
- If mismatched data exists, add a step to clean up orphaned records before applying the constraint

### Cascade Behavior
- Maintain `ON DELETE cascade` for both `report_id` and `ad_id` foreign keys
- When a report is deleted, associated `report_ads` entries should be automatically removed
- When an ad creative is deleted, associated `report_ads` entries should be automatically removed

### Testing Scope
- Test all three analysis types: bulk, component, and landing page
- Test with various numbers of ads (single ad, multiple ads, many ads)
- Verify foreign key constraint enforcement (cannot insert invalid creative IDs)
- Verify cascade deletes work correctly

### Deprecated Schema Cleanup
- The `ads` table is marked as deprecated but still exists in the schema
- Consider creating a follow-up task to fully remove the deprecated `ads` table
- Ensure all foreign key references are migrated before removing the deprecated table
- Update all documentation to reflect the normalized schema as the primary structure

### Schema Alignment
- This fix aligns the `report_ads` table with the normalized schema architecture
- All new features should use `ad_creatives` instead of the deprecated `ads` table
- The facade pattern in `src/lib/db/repositories/ads.ts` provides backward compatibility but should be phased out

### Production Considerations
- Ensure this migration is tested thoroughly in development before production deployment
- The migration should be idempotent (safe to run multiple times)
- Consider adding a rollback migration in case issues are discovered in production
- Monitor production logs after deployment for any foreign key constraint errors
