/**
 * Assign existing data to a user and remove default constraints
 */

import { sql } from 'drizzle-orm'
import { db } from '../client'

const USER_ID = '370c7f0a-0b37-4307-85fe-b3941dcaf7a6'

async function assignUserData() {
  console.log(`Assigning existing data to user: ${USER_ID}`)

  try {
    // Update competitors
    console.log('Updating competitors...')
    await db.execute(sql`
      UPDATE competitors
      SET user_id = ${USER_ID}
      WHERE user_id = 'migration-pending'
    `)
    console.log(`✓ Updated competitors`)

    // Update reports
    console.log('Updating reports...')
    await db.execute(sql`
      UPDATE reports
      SET user_id = ${USER_ID}
      WHERE user_id = 'migration-pending'
    `)
    console.log(`✓ Updated reports`)

    // Update analysis_tasks
    console.log('Updating analysis_tasks...')
    await db.execute(sql`
      UPDATE analysis_tasks
      SET user_id = ${USER_ID}
      WHERE user_id = 'migration-pending'
    `)
    console.log(`✓ Updated analysis_tasks`)

    // Remove default constraints
    console.log('\nRemoving default constraints...')

    await db.execute(sql`
      ALTER TABLE competitors ALTER COLUMN user_id DROP DEFAULT
    `)
    console.log('✓ Removed default from competitors.user_id')

    await db.execute(sql`
      ALTER TABLE reports ALTER COLUMN user_id DROP DEFAULT
    `)
    console.log('✓ Removed default from reports.user_id')

    await db.execute(sql`
      ALTER TABLE analysis_tasks ALTER COLUMN user_id DROP DEFAULT
    `)
    console.log('✓ Removed default from analysis_tasks.user_id')

    console.log('\n✅ All data successfully assigned to user!')
    console.log(`User ID: ${USER_ID}`)

  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  }
}

assignUserData()
  .then(() => {
    console.log('\nMigration process completed.')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\nMigration process failed:', error)
    process.exit(1)
  })
