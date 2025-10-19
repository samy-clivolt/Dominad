/**
 * Migration: Add user authentication columns to existing tables
 *
 * This migration adds userId columns to competitors, reports, and analysis_tasks tables
 * to enable user-based data isolation with Supabase Auth.
 *
 * IMPORTANT: Before running this migration:
 * 1. Backup your database
 * 2. Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set
 * 3. Create a default user in Supabase Auth or assign existing data to a specific user
 *
 * Run with: pnpm tsx src/lib/db/migrations/add-user-auth.ts
 */

import { sql } from 'drizzle-orm'
import { db } from '../client'

async function migrate() {
  console.log('Starting authentication migration...')

  try {
    // Add userId column to competitors table
    console.log('Adding user_id column to competitors table...')
    await db.execute(sql`
      ALTER TABLE competitors
      ADD COLUMN IF NOT EXISTS user_id TEXT NOT NULL DEFAULT 'migration-pending';
    `)

    // Add index for competitors.user_id
    console.log('Creating index on competitors.user_id...')
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS competitors_user_id_idx ON competitors(user_id);
    `)

    // Add userId column to reports table
    console.log('Adding user_id column to reports table...')
    await db.execute(sql`
      ALTER TABLE reports
      ADD COLUMN IF NOT EXISTS user_id TEXT NOT NULL DEFAULT 'migration-pending';
    `)

    // Add index for reports.user_id
    console.log('Creating index on reports.user_id...')
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS reports_user_id_idx ON reports(user_id);
    `)

    // Add userId column to analysis_tasks table
    console.log('Adding user_id column to analysis_tasks table...')
    await db.execute(sql`
      ALTER TABLE analysis_tasks
      ADD COLUMN IF NOT EXISTS user_id TEXT NOT NULL DEFAULT 'migration-pending';
    `)

    // Add index for analysis_tasks.user_id
    console.log('Creating index on analysis_tasks.user_id...')
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS analysis_tasks_user_id_idx ON analysis_tasks(user_id);
    `)

    console.log('\nMigration completed successfully!')
    console.log('\nIMPORTANT NEXT STEPS:')
    console.log('1. Update existing records to assign them to a valid user_id from auth.users')
    console.log('2. Remove the DEFAULT constraint after assigning valid user_ids')
    console.log('\nExample SQL to update records:')
    console.log(`
      -- First, create or get a user ID from Supabase Auth Dashboard
      -- Then run:
      UPDATE competitors SET user_id = '<your-user-id>' WHERE user_id = 'migration-pending';
      UPDATE reports SET user_id = '<your-user-id>' WHERE user_id = 'migration-pending';
      UPDATE analysis_tasks SET user_id = '<your-user-id>' WHERE user_id = 'migration-pending';

      -- After assigning valid user_ids, remove defaults:
      ALTER TABLE competitors ALTER COLUMN user_id DROP DEFAULT;
      ALTER TABLE reports ALTER COLUMN user_id DROP DEFAULT;
      ALTER TABLE analysis_tasks ALTER COLUMN user_id DROP DEFAULT;
    `)

  } catch (error) {
    console.error('Migration failed:', error)
    throw error
  }
}

migrate()
  .then(() => {
    console.log('\nMigration process completed.')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\nMigration process failed:', error)
    process.exit(1)
  })
