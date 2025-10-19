# Bug: JSON Parse Error in /api/ads Endpoint

## Bug Description
The `/api/ads` API endpoint is failing with a 500 Internal Server Error when fetching ads for a competitor. The error occurs during data transformation when attempting to parse the `surfaceStats` field from the database. The error message is:

```
SyntaxError: "[object Object]" is not valid JSON
at JSON.parse (<anonymous>)
at /Users/samy/Documents/GitHub/dominad/.next/server/chunks/[root-of-the-server]__30bb3aef._.js:1147:59
```

**Expected Behavior:** The API should successfully return ads for a competitor with properly parsed data.

**Actual Behavior:** The API returns a 500 error and fails to parse JSON data, causing the frontend to display an error message.

## Problem Statement
The `surfaceStats` field in the `ad_region_stats` table is stored as a JSONB column in PostgreSQL. When this data is retrieved and passed to `transformCreativeToAd()`, the code attempts to parse it as a string using `JSON.parse()`. However, PostgreSQL JSONB columns are automatically deserialized by the database driver (Drizzle ORM) into JavaScript objects. When `JSON.parse()` is called on an already-parsed object, JavaScript converts the object to the string `"[object Object]"` and then tries to parse that string, causing the error.

## Solution Statement
Remove the unnecessary `JSON.parse()` call on the `surfaceStats` field in the `transformCreativeToAd()` function. Since Drizzle ORM with PostgreSQL automatically deserializes JSONB columns, the data is already a JavaScript object and doesn't need additional parsing. The fix involves treating `surfaceStats` as an already-parsed object rather than a JSON string.

## Steps to Reproduce
1. Start the development server with `pnpm dev` or `sh scripts/sh/start.sh`
2. Navigate to `/dashboard/competitors/1` in the browser
3. Observe the console error: "Error fetching ads:"
4. Check the server logs for the JSON parsing error
5. Verify the API endpoint `/api/ads?competitorId=1` returns a 500 error

## Root Cause Analysis
The root cause is in `src/lib/dashboard/ad-transformer.ts` at line 46:

```typescript
surfaceServingStats: stat.surfaceStats ? JSON.parse(stat.surfaceStats as string) : undefined,
```

**Why this is wrong:**
1. The `surfaceStats` field is defined as `jsonb` in the PostgreSQL schema (`src/lib/db/schema.ts`)
2. PostgreSQL's JSONB type automatically serializes/deserializes JSON data
3. Drizzle ORM respects this and returns JSONB fields as already-parsed JavaScript objects
4. The code incorrectly assumes `surfaceStats` is a JSON string and tries to parse it
5. When `JSON.parse()` is called on an object, JavaScript converts it to `"[object Object]"` string representation
6. Attempting to parse `"[object Object]"` as JSON fails with the syntax error

**Additional Context:**
- This bug was introduced during migration from LibSQL (SQLite) to Supabase (PostgreSQL)
- In SQLite, JSON fields are stored as text strings and require explicit `JSON.parse()`
- In PostgreSQL with Drizzle ORM, JSONB fields are automatically handled
- The same issue may exist in other transformer functions if similar patterns are used

## Relevant Files
Use these files to fix the bug:

### `src/lib/dashboard/ad-transformer.ts`
- **Why relevant:** Contains the `transformCreativeToAd()` function with the incorrect `JSON.parse()` call on line 46
- **What needs fixing:** Remove the `JSON.parse()` call and type cast, directly use `stat.surfaceStats`

### `src/lib/db/schema.ts` (lines 145-174)
- **Why relevant:** Defines the `adRegionStats` table schema with `surfaceStats` as a JSONB column
- **What to verify:** Confirm the column type is `jsonb` (which auto-parses)

### `src/lib/db/repositories/ads.ts`
- **Why relevant:** Uses the transformer function; verify no other JSON parsing issues exist
- **What to check:** Ensure the facade pattern correctly passes data through the transformer

### `src/app/api/ads/route.ts`
- **Why relevant:** The API route that's failing; verify error handling works after fix
- **What to check:** Ensure proper error messages and status codes are returned

## Step by Step Tasks

### 1. Fix the JSON.parse() error in ad-transformer.ts
- Open `src/lib/dashboard/ad-transformer.ts`
- Locate line 46 in the `transformCreativeToAd()` function
- Replace `JSON.parse(stat.surfaceStats as string)` with direct usage of `stat.surfaceStats`
- Update the code to properly type the field without string casting
- The fixed line should be: `surfaceServingStats: stat.surfaceStats || undefined,`

### 2. Verify similar issues don't exist in the codebase
- Search for other `JSON.parse()` calls on JSONB fields in the transformer file
- Check `transformAdToCreative()` function for similar issues with `surfaceStats`
- Verify line 166 doesn't have the opposite problem (JSON.stringify on already-stringified data)
- Ensure all JSONB field handling is consistent with PostgreSQL behavior

### 3. Test the fix locally
- Start the development server with `pnpm dev`
- Navigate to `/dashboard/competitors/1`
- Verify ads load successfully without errors
- Check the browser console for no errors
- Verify the server logs show successful API responses

### 4. Run validation commands
- Execute all validation commands listed below
- Ensure all tests pass
- Verify TypeScript compilation succeeds
- Confirm the application builds without errors

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

```bash
# 1. Type check the entire codebase
pnpm tsc --noEmit

# 2. Reproduce the bug before fix (should fail)
# Start dev server and curl the API
curl http://localhost:3000/api/ads?competitorId=1

# 3. After applying fix, verify API works (should succeed with 200)
curl -i http://localhost:3000/api/ads?competitorId=1

# 4. Verify the fix in the browser
# Manual test: Navigate to http://localhost:3000/dashboard/competitors/1
# Expected: Ads should load without errors

# 5. Check for similar patterns in codebase
grep -r "JSON\.parse.*surfaceStats" src/
grep -r "JSON\.parse.*jsonb" src/

# 6. Build the application to ensure no build errors
pnpm build
```

## Notes
- **Database Migration Context:** This bug was introduced during the LibSQL to Supabase (PostgreSQL) migration. SQLite stores JSON as text, requiring explicit parsing. PostgreSQL JSONB auto-parses, making the `JSON.parse()` call redundant and incorrect.

- **Testing Recommendation:** After fixing this bug, create a test case that validates JSONB field handling to prevent regression if migrating databases again in the future.

- **Similar Patterns:** Review all JSONB field usage in transformer functions to ensure consistent handling. Check for both over-parsing (calling `JSON.parse()` on already-parsed data) and over-stringifying (calling `JSON.stringify()` on already-stringified data).

- **Type Safety:** Consider updating TypeScript types to better reflect that JSONB fields from Drizzle ORM are already deserialized objects, not strings.
