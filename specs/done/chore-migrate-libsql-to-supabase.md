# Chore: Migrate Database from LibSQL to Supabase

## Chore Description
Migrate the current LibSQL (SQLite-compatible) database to Supabase (PostgreSQL) without changing any other functionality. This involves:
1. Updating the database client from `@libsql/client` to Supabase's PostgreSQL client
2. Converting Drizzle ORM configuration from SQLite dialect to PostgreSQL dialect
3. Converting SQLite-specific SQL syntax to PostgreSQL-compatible syntax
4. Updating schema definitions from `sqliteTable` to `pgTable`
5. Converting SQLite data types to PostgreSQL equivalents
6. Removing SQLite-specific PRAGMA statements
7. Updating environment variables and configuration
8. Regenerating migrations for PostgreSQL
9. Ensuring all existing features continue to work without modification

## Relevant Files
Use these files to resolve the chore:

### Database Core Files
- **`src/lib/db/client.ts`** - Database client initialization; currently uses `@libsql/client` and `drizzle-orm/libsql`, needs to switch to Supabase PostgreSQL client
- **`src/lib/db/schema.ts`** - Schema definitions; uses `sqliteTable` and SQLite data types, needs conversion to `pgTable` and PostgreSQL types
- **`src/lib/db/migrations.ts`** - Migration runner; uses `drizzle-orm/libsql/migrator`, needs to use PostgreSQL migrator
- **`drizzle.config.ts`** - Drizzle Kit configuration; currently set to `dialect: "sqlite"`, needs to switch to `dialect: "postgresql"`

### Repository Files (need minor updates for PostgreSQL compatibility)
- **`src/lib/db/repositories/competitors.ts`** - Uses `sql`(datetime('now'))` which is SQLite-specific
- **`src/lib/db/repositories/ads.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/ad-creatives.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/ad-variations.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/ad-region-stats.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/analysis-tasks.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/ad-insights.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/reports.ts`** - May contain SQLite-specific SQL functions
- **`src/lib/db/repositories/report-ads.ts`** - May contain SQLite-specific SQL functions

### Configuration & Environment Files
- **`.env.example`** - Environment variables template; needs Supabase connection string examples instead of LibSQL/Turso
- **`package.json`** - Dependencies; needs to replace `@libsql/client`, `libsql`, and `@mastra/libsql` with PostgreSQL equivalents

### Script Files
- **`scripts/db-seed.ts`** - Database seeding script; should work without changes, but needs validation
- **`scripts/db-setup.ts`** - Database setup script; should work without changes, but needs validation

### New Files
None required - we're only modifying existing files to switch the database backend.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Install Supabase and PostgreSQL Dependencies
- Install `@supabase/supabase-js` for Supabase client
- Install `pg` for PostgreSQL driver (required by Drizzle)
- Install `drizzle-orm` PostgreSQL adapter (if not already included)
- Remove `@libsql/client`, `libsql`, and `@mastra/libsql` packages
- Update `package.json` with the new dependencies

### Step 2: Update Environment Variables Configuration
- Update `.env.example` to include Supabase connection variables:
  - `SUPABASE_URL` - Supabase project URL
  - `SUPABASE_ANON_KEY` - Supabase anonymous key
  - `DATABASE_URL` - PostgreSQL connection string from Supabase
- Remove Turso-specific variables (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`)
- Keep existing non-database environment variables unchanged

### Step 3: Update Drizzle Configuration
- Modify `drizzle.config.ts`:
  - Change `dialect` from `"sqlite"` to `"postgresql"`
  - Update `dbCredentials` to use PostgreSQL connection string format
  - Ensure proper connection string from `DATABASE_URL` environment variable

### Step 4: Convert Database Schema to PostgreSQL
- Modify `src/lib/db/schema.ts`:
  - Replace `import { sqliteTable } from "drizzle-orm/sqlite-core"` with `import { pgTable } from "drizzle-orm/pg-core"`
  - Replace all `sqliteTable(...)` calls with `pgTable(...)`
  - Convert SQLite data types to PostgreSQL equivalents:
    - `text("field")` → `text("field")` (stays the same)
    - `integer("field")` → `integer("field")` (stays the same for regular integers)
    - `integer("field", { mode: "boolean" })` → `boolean("field")`
    - `text("field", { mode: "json" })` → `jsonb("field")` for better JSON support
  - Replace SQLite default datetime expressions:
    - `default(sql`(datetime('now'))`)` → `default(sql`now()`)` or use `timestamp("field").defaultNow()`
  - Update index definitions if needed (PostgreSQL syntax is similar but may have differences)
  - Import PostgreSQL-specific types: `import { text, integer, boolean, jsonb, timestamp, index } from "drizzle-orm/pg-core"`

### Step 5: Update Database Client
- Modify `src/lib/db/client.ts`:
  - Remove LibSQL client imports (`@libsql/client`, `drizzle-orm/libsql`)
  - Import Supabase client and PostgreSQL Drizzle adapter
  - Update `getClient()` function to create a Supabase client instead of LibSQL client
  - Remove SQLite-specific PRAGMA statements (`enableWAL` function and its usage)
  - Update connection test in `testConnection()` to use PostgreSQL-compatible query
  - Use Supabase connection pooling and proper PostgreSQL client initialization
  - Example structure:
    ```typescript
    import { createClient } from '@supabase/supabase-js'
    import { drizzle } from 'drizzle-orm/postgres-js'
    import postgres from 'postgres'
    ```

### Step 6: Update Migration Runner
- Modify `src/lib/db/migrations.ts`:
  - Replace `import { migrate } from "drizzle-orm/libsql/migrator"` with `import { migrate } from "drizzle-orm/postgres-js/migrator"`
  - Ensure migration runner works with PostgreSQL client
  - Keep the same migration folder path (`./drizzle`)

### Step 7: Update Repository SQL Functions
- Review and update all repository files in `src/lib/db/repositories/`:
  - Replace SQLite datetime functions:
    - `sql`(datetime('now'))`` → `sql`now()`` or use Drizzle's `.defaultNow()`
  - Review any raw SQL queries for SQLite-specific syntax
  - Ensure JSON operations use PostgreSQL JSONB syntax if any custom queries exist
  - Update files:
    - `competitors.ts`
    - `ads.ts`
    - `ad-creatives.ts`
    - `ad-variations.ts`
    - `ad-region-stats.ts`
    - `analysis-tasks.ts`
    - `ad-insights.ts`
    - `reports.ts`
    - `report-ads.ts`

### Step 8: Delete Old SQLite Migration Files
- Delete all existing migration files in `drizzle/` directory:
  - Remove `drizzle/*.sql` files (these are SQLite-specific migrations)
  - Remove `drizzle/meta/*.json` files
  - Keep the `drizzle/` directory structure for new PostgreSQL migrations

### Step 9: Generate New PostgreSQL Migrations
- Run `pnpm db:generate` to create new PostgreSQL migrations from the updated schema
- Verify the generated SQL files use PostgreSQL syntax
- Review migration files to ensure:
  - Proper PostgreSQL data types
  - Correct index definitions
  - Proper foreign key constraints
  - JSONB columns instead of JSON text

### Step 10: Setup Supabase Project and Database
- Create a new Supabase project (or use existing)
- Get the Supabase project URL and anonymous key from project settings
- Get the PostgreSQL connection string from Supabase dashboard
- Update local `.env` file with Supabase credentials:
  - `SUPABASE_URL=https://xxx.supabase.co`
  - `SUPABASE_ANON_KEY=xxx`
  - `DATABASE_URL=postgresql://postgres:[password]@xxx.supabase.co:5432/postgres`

### Step 11: Apply Migrations to Supabase
- Run `pnpm db:push` to apply the new PostgreSQL migrations to Supabase
- Verify tables are created correctly in Supabase dashboard
- Check that all indexes, foreign keys, and constraints are properly created

### Step 12: Seed Database (Optional)
- If needed, run `pnpm db:seed` to populate the database with initial data
- Verify data is inserted correctly into Supabase PostgreSQL database

### Step 13: Run Validation Commands
- Execute all validation commands below to ensure zero regressions
- Test all application features to ensure database operations work correctly
- Verify that API endpoints function properly with PostgreSQL backend

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm db:generate` - Generate PostgreSQL migrations without errors
- `pnpm db:push` - Apply migrations to Supabase successfully
- `pnpm tsc --noEmit` - TypeScript compilation succeeds with no type errors
- `pnpm lint` - Linting passes without errors
- `pnpm build` - Production build succeeds without errors
- `pnpm dev` - Development server starts without database connection errors

## Notes

### Important PostgreSQL vs SQLite Differences
1. **Data Types**:
   - SQLite uses `INTEGER` for booleans; PostgreSQL has native `BOOLEAN` type
   - SQLite stores JSON as TEXT; PostgreSQL has native `JSON` and `JSONB` types (prefer JSONB for better performance)
   - SQLite uses TEXT for timestamps; PostgreSQL has native `TIMESTAMP` type

2. **SQL Functions**:
   - SQLite: `datetime('now')` → PostgreSQL: `now()` or `current_timestamp`
   - Date/time operations differ significantly between databases

3. **PRAGMA Statements**:
   - SQLite uses PRAGMA for configuration (WAL mode, busy timeout)
   - PostgreSQL doesn't use PRAGMA - these statements should be removed

4. **Auto-increment Primary Keys**:
   - SQLite: `INTEGER PRIMARY KEY` auto-increments
   - PostgreSQL: Use `SERIAL`, `BIGSERIAL`, or `GENERATED ALWAYS AS IDENTITY`
   - This codebase uses text IDs (nanoid), so no changes needed

5. **Connection Management**:
   - Supabase provides connection pooling by default
   - PostgreSQL connections are more resource-intensive than SQLite
   - Use Supabase client properly to avoid connection exhaustion

### Supabase-Specific Considerations
- Supabase provides both REST API and direct PostgreSQL access
- For this migration, we're using direct PostgreSQL connection via Drizzle ORM
- Supabase connection string includes SSL by default
- Consider using connection pooling for production (Supabase Pooler)
- Row Level Security (RLS) is disabled by default but can be enabled later

### Rollback Strategy
If migration fails or issues arise:
1. Keep a backup of the SQLite database file (`dev.db`)
2. Keep the old dependencies in `package.json` commented out
3. Document any data that was in Supabase for potential recovery
4. The old LibSQL code can be restored by reverting git changes

### Testing Checklist After Migration
- ✅ Competitor CRUD operations work
- ✅ Ad scraping and storage functions properly
- ✅ Analysis tasks can be created and updated
- ✅ Reports generation and retrieval works
- ✅ Foreign key relationships are maintained
- ✅ JSON fields (targetCountries, variations, results) serialize/deserialize correctly
- ✅ Timestamps are created and updated properly
- ✅ Indexes improve query performance
- ✅ All API endpoints return correct data
- ✅ Database seed script populates data correctly
