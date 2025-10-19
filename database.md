# Dominad Database Documentation

## Overview

Dominad uses **Supabase PostgreSQL** as its primary database, managed through **Drizzle ORM** for type-safe database operations. The database architecture follows a normalized schema design with a clear separation between business entities and supports multi-tenancy through user-scoped data access.

## Database Stack

### Core Technologies
- **Database**: Supabase PostgreSQL (hosted PostgreSQL with additional features)
- **ORM**: Drizzle ORM for type-safe queries and migrations
- **Connection**: PostgreSQL client via `postgres` npm package
- **Authentication**: Supabase Auth (integrated with database via `user_id` fields)

### Supabase Extensions
The following PostgreSQL extensions are enabled:
- `pgcrypto` - Cryptographic functions
- `pg_stat_statements` - Query performance monitoring
- `uuid-ossp` - UUID generation
- `pg_graphql` - GraphQL support
- `supabase_vault` - Secure secrets storage

## Database Schema

### Business Domain Tables

#### 1. `competitors`
**Purpose**: Core table storing tracked competitor information
```sql
- id (text, PK) - Unique identifier
- user_id (text, NOT NULL) - References Supabase auth.users
- name (text) - Competitor business name
- website (text) - Company website URL
- domain (text) - Domain name for tracking
- status (text) - Active/Inactive/Monitoring
- google_advertiser_id (text) - Google Ads advertiser ID
- target_countries (jsonb) - Array of ISO country codes
- target_languages (jsonb) - Array of language codes
- niche (text) - Business niche/vertical
- industry (text) - Industry classification
- last_analysis_date (text) - ISO date of last analysis
- is_monitoring (boolean) - Auto-monitoring flag
- created_at/updated_at (timestamps)
```
**Indexes**: `google_advertiser_id`, `status`, `user_id`
**Referenced by**: All ad-related tables via foreign keys

#### 2. `ad_creatives` (Primary Ad Storage)
**Purpose**: Stores unique ad creatives from Google Ads (normalized schema)
```sql
- id (text, PK) - Apify creative ID (e.g., "CR10435096316668280833")
- competitor_id (text, FK) - Links to competitors table
- advertiser_id (text) - Apify advertiser ID
- advertiser_name (text) - Advertiser display name
- format (text) - TEXT/IMAGE/VIDEO
- platform (text) - YouTube/Google Search/Display
- preview_url (text) - Ad preview URL
- video_url (text, nullable) - YouTube video URL for video ads
- ad_type (text) - Mapped type: text/image/video
- first_seen_date (text) - Earliest detection date
- last_seen_date (text) - Most recent detection date
- detected_date (text) - When first scraped
- status (text) - Active/Paused/Removed
- impressions_lower_bound (integer) - Min impressions
- impressions_upper_bound (integer) - Max impressions
- views (integer, nullable) - YouTube view count
- regions (jsonb) - Array of region codes
- created_at/updated_at (timestamps)
```
**Indexes**: `competitor_id`, `platform`, `status`, `detected_date`, `advertiser_id`

#### 3. `ad_variations`
**Purpose**: Stores different headline/description combinations per creative
```sql
- id (text, PK) - Composite: ${creative_id}-${variation_hash}
- creative_id (text, FK) - Links to ad_creatives
- headline (text) - Ad headline text
- description (text) - Ad description text
- click_through_url (text) - Landing page URL
- image_url (text) - Thumbnail/logo URL
- target_keywords (jsonb) - Array of keywords
- first_seen_date (text) - First detection
- last_seen_date (text) - Last detection
- status (text) - Active/Paused/Removed
- created_at/updated_at (timestamps)
```
**Indexes**: `creative_id`, `status`, unique on (`creative_id`, `headline`, `description`)

#### 4. `ad_region_stats`
**Purpose**: Time-series data for regional ad performance
```sql
- id (text, PK) - Generated nanoid
- creative_id (text, FK) - Links to ad_creatives
- region_code (text) - ISO country code
- region_name (text) - Full country name
- first_shown (text) - Date first shown in region
- last_shown (text) - Date last shown in region
- impressions_lower_bound (integer) - Min regional impressions
- impressions_upper_bound (integer) - Max regional impressions
- snapshot_date (text) - When snapshot was taken
- surface_stats (jsonb) - Platform-specific stats
- created_at (timestamp)
```
**Indexes**: `creative_id`, `region_code`, `snapshot_date`, composite time-series index

#### 5. `ads` (DEPRECATED)
**Purpose**: Legacy table - being phased out in favor of normalized schema
- Still exists for backward compatibility
- New code should use `ad_creatives`, `ad_variations`, and `ad_region_stats`

### Analysis & Reporting Tables

#### 6. `analysis_tasks`
**Purpose**: Tracks AI-driven analysis jobs
```sql
- id (text, PK)
- user_id (text) - User who initiated task
- competitor_id (text, FK) - Target competitor
- type (text) - full-scan/keyword-analysis/creative-analysis
- status (text) - pending/running/completed/failed
- parameters (jsonb) - Task configuration
- start_date (text) - Task start time
- end_date (text) - Task completion time
- progress (integer) - 0-100 percentage
- results (text) - Analysis output
- error_message (text) - Error details if failed
- created_at/updated_at (timestamps)
```
**Indexes**: `competitor_id`, `status`, `type`, `user_id`

#### 7. `ad_insights`
**Purpose**: Stores computed metrics and AI analysis results
```sql
- id (text, PK)
- competitor_id (text, FK)
- metric_name (text) - Metric identifier
- value (real) - Current metric value
- previous_value (real) - Previous period value
- trend (text) - up/down/stable
- period (text) - Time period (e.g., "last-7-days")
- category (text) - Metric category
- ai_analysis (jsonb) - AI video analysis results
- landing_page_analysis (jsonb) - Landing page analysis
- created_at (timestamp)
```
**Indexes**: `competitor_id`, `category`, `period`

#### 8. `reports`
**Purpose**: Stores generated analysis reports
```sql
- id (text, PK)
- user_id (text) - Report owner
- competitor_id (text, FK)
- competitor_name (text) - Denormalized for performance
- type (text) - Report type classification
- name (text) - Report title
- date (text) - Report generation date
- status (text) - Draft/Published/Archived
- analysis_type (text) - bulk-ads/component-specific/landing-page
- filters (jsonb) - Applied filters
- results (jsonb) - Analysis results
- insights (jsonb) - Key insights
- metadata (jsonb) - Additional metadata
- created_at/updated_at (timestamps)
```
**Indexes**: `competitor_id`, `type`, `analysis_type`, `date`, `user_id`

#### 9. `report_ads`
**Purpose**: Junction table linking reports to analyzed ads
```sql
- id (text, PK)
- report_id (text, FK) - Links to reports
- ad_id (text, FK) - Links to ad_creatives
- created_at (timestamp)
```
**Indexes**: `report_id`, `ad_id`, unique on (`report_id`, `ad_id`)

### Mastra Integration Tables

These tables support the Mastra AI agent framework:

#### 10. `mastra_threads`
- Stores conversation threads with AI agents
- Links to resources via `resourceId`

#### 11. `mastra_messages`
- Individual messages within threads
- Contains role, content, and type information

#### 12. `mastra_workflow_snapshot`
- Workflow execution snapshots
- Tracks workflow runs and states

#### 13. `mastra_traces`
- Distributed tracing for debugging
- Performance monitoring data

#### 14. `mastra_ai_spans`
- AI operation spans for observability
- Input/output tracking for LLM calls

#### 15. `mastra_scorers`
- Scoring and evaluation results
- Quality metrics for AI outputs

#### 16. `mastra_evals`
- Evaluation runs for testing
- Benchmarking AI agent performance

#### 17. `mastra_resources`
- Shared resources and working memory
- Metadata storage for agents

## Database Migrations

### Migration History
The database schema has evolved through three major migrations:

#### Migration 0000: Initial Schema (nifty_caretaker)
- Created core tables: `ad_creatives`, `ad_insights`, `ad_region_stats`, `ad_variations`
- Established normalized schema for ad data
- Set up competitor tracking infrastructure

#### Migration 0001: Bug Fix (romantic_texas_twister)
- Fixed data type issue in `ad_insights.value` column
- Changed from integer to real for decimal values

#### Migration 0002: User Authentication (glamorous_the_spike)
- Added `user_id` columns to support multi-tenancy
- Linked tables to Supabase Auth system
- Added indexes for user-scoped queries

## File Structure & Architecture

### Core Database Files

#### Configuration
- `/drizzle.config.ts` - Drizzle ORM configuration
- `/src/lib/db/client.ts` - PostgreSQL client setup and connection management
- `/src/lib/db/schema.ts` - Complete schema definition with TypeScript types

#### Migrations
- `/drizzle/` - SQL migration files
- `/drizzle/meta/` - Migration metadata
- `/src/lib/db/migrations/` - Programmatic migration scripts

#### Repository Pattern
All database operations use the repository pattern for clean separation:

- `/src/lib/db/repositories/competitors.ts` - Competitor CRUD operations
- `/src/lib/db/repositories/ad-creatives.ts` - Ad creative management
- `/src/lib/db/repositories/ad-variations.ts` - Ad variation tracking
- `/src/lib/db/repositories/ad-region-stats.ts` - Regional statistics
- `/src/lib/db/repositories/ads.ts` - Legacy ad operations (deprecated)
- `/src/lib/db/repositories/analysis-tasks.ts` - Task management
- `/src/lib/db/repositories/ad-insights.ts` - Metrics and insights
- `/src/lib/db/repositories/reports.ts` - Report generation
- `/src/lib/db/repositories/report-ads.ts` - Report-ad associations

### API Routes
Database interactions through Next.js API routes:

#### Competitor Management
- `/src/app/api/competitors/route.ts` - GET (list), POST (create)
- `/src/app/api/competitors/[id]/route.ts` - GET, PATCH, DELETE

#### Ad Management
- `/src/app/api/ads/route.ts` - GET (list), POST (create)
- `/src/app/api/ads/[id]/route.ts` - GET, PATCH, DELETE

#### Analysis & Reporting
- `/src/app/api/analyze-ads/route.ts` - Bulk ad analysis
- `/src/app/api/analyze-video-ad/route.ts` - Video analysis with Gemini
- `/src/app/api/analyze-landing-page/route.ts` - Landing page analysis
- `/src/app/api/analysis-tasks/route.ts` - Task management
- `/src/app/api/reports/route.ts` - Report CRUD operations

#### Data Scraping
- `/src/app/api/scrape-google-ads/route.ts` - Apify integration for ad scraping

### Authentication Integration
- `/src/lib/supabase/server.ts` - Server-side Supabase client
- `/src/lib/supabase/client.ts` - Client-side Supabase client
- `/src/lib/supabase/middleware.ts` - Auth middleware
- `/src/lib/auth/session.ts` - Session management
- `/src/lib/auth/actions.ts` - Auth server actions

### Data Transformation
- `/src/lib/dashboard/apify-transformer.ts` - Apify data to database schema
- `/src/lib/dashboard/ad-transformer.ts` - Ad data transformations
- `/src/lib/analysis/analysis-service.ts` - Analysis orchestration

## Database Access Patterns

### Multi-Tenancy
All business tables include `user_id` field for data isolation:
```typescript
// Example: User-scoped query
const competitors = await db
  .select()
  .from(competitors)
  .where(eq(competitors.userId, userId));
```

### Repository Pattern
All database operations go through repositories:
```typescript
// Example: Repository usage
import * as competitorRepo from '@/lib/db/repositories/competitors';

const competitor = await competitorRepo.create({
  id: nanoid(),
  userId: session.user.id,
  name: "Competitor Inc",
  // ... other fields
});
```

### Transaction Support
Complex operations use transactions:
```typescript
await db.transaction(async (tx) => {
  // Create report
  const report = await tx.insert(reports).values(reportData);
  // Link ads to report
  await tx.insert(reportAds).values(adLinks);
});
```

### Type Safety
Drizzle provides full type inference:
```typescript
// Automatically typed from schema
type Competitor = typeof competitors.$inferSelect;
type NewCompetitor = typeof competitors.$inferInsert;
```

## Performance Considerations

### Indexes
Strategic indexes for common query patterns:
- User-scoped queries (`user_id` indexes)
- Time-based queries (`detected_date`, `snapshot_date`)
- Status filtering (`status` indexes)
- Foreign key lookups (all FK columns indexed)

### Connection Pooling
```typescript
// PostgreSQL connection pool configuration
postgres(databaseUrl, {
  max: 10,          // Maximum connections
  idle_timeout: 20, // Idle connection timeout
  connect_timeout: 10, // Connection timeout
});
```

### Data Normalization
- Normalized schema reduces data duplication
- Junction tables for many-to-many relationships
- JSONB fields for flexible, semi-structured data

## Security Features

### Row-Level Security (RLS)
- Currently disabled but can be enabled per table
- User data isolation through application-level checks
- All queries include `user_id` filtering

### Authentication
- Supabase Auth integration
- JWT tokens for API authentication
- Session-based access control

### Data Validation
- Schema-level constraints
- Type checking via TypeScript
- Input validation in API routes

## Monitoring & Debugging

### Logging
- Comprehensive logging via Pino
- Database operation tracking
- Error reporting with context

### Performance Monitoring
- `pg_stat_statements` extension enabled
- Query performance tracking
- Connection pool monitoring

## Backup & Recovery

### Supabase Features
- Automated daily backups
- Point-in-time recovery
- Database branching for testing

### Migration Management
- Version-controlled migrations
- Rollback capabilities
- Schema diffing with Drizzle Kit

## Best Practices

### Development Workflow
1. Define schema changes in `/src/lib/db/schema.ts`
2. Generate migration: `pnpm db:generate`
3. Review generated SQL in `/drizzle/`
4. Apply migration: `pnpm db:push`
5. Update repositories and types

### Query Optimization
- Use indexes for frequent queries
- Batch operations when possible
- Leverage JSONB for flexible data
- Monitor slow queries

### Data Integrity
- Use transactions for related operations
- Implement soft deletes where appropriate
- Maintain referential integrity
- Regular data validation

## Environment Variables

Required for database connection:
```env
# Supabase Database URL
DATABASE_URL="postgresql://postgres.[project-id]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Supabase API Keys
SUPABASE_URL="https://[project-id].supabase.co"
SUPABASE_ANON_KEY="[anon-key]"
```

## Troubleshooting

### Common Issues

1. **Connection Errors**
   - Check DATABASE_URL is set correctly
   - Verify network connectivity
   - Check connection pool limits

2. **Migration Failures**
   - Ensure database user has DDL permissions
   - Check for conflicting schema changes
   - Review migration SQL for errors

3. **Type Mismatches**
   - Regenerate types after schema changes
   - Check for outdated TypeScript definitions
   - Ensure ORM version compatibility

4. **Performance Issues**
   - Review query patterns with EXPLAIN
   - Check for missing indexes
   - Monitor connection pool usage
   - Consider query optimization

## Future Considerations

### Planned Improvements
- Enable Row-Level Security (RLS)
- Implement database triggers for audit logs
- Add materialized views for analytics
- Optimize JSONB queries with GIN indexes
- Implement partitioning for time-series data

### Scaling Strategies
- Read replicas for analytics queries
- Connection pooling optimization
- Query caching layer
- Database sharding if needed
- Archive old data to cold storage