# Bug: 404 Error on Competitor Detail Page Refresh

## Bug Description

When a user refreshes the competitor detail page (`/dashboard/competitors/[id]`) after an analysis completes, the page systematically throws a 404 error with the message `NEXT_HTTP_ERROR_FALLBACK;404`. The error originates from the `notFound()` function being called in the `CompetitorDetailPage` component.

**Symptoms:**
- Page loads correctly on initial navigation
- Refreshing the page (F5 or Cmd+R) causes immediate 404 error
- Error is logged as a component error at the client level
- User is redirected to 404 page, losing their current view

**Expected Behavior:**
- Page should load correctly on refresh, displaying the competitor details
- Competitor data should be fetched from the context provider
- No 404 errors should occur for valid competitor IDs

**Actual Behavior:**
- Page throws 404 error immediately on refresh
- `getCompetitorById()` returns `undefined` during the re-render after refresh
- `notFound()` is called, triggering the 404 error boundary

## Problem Statement

The competitor detail page has a race condition between:
1. The async `params` resolution (which sets the `id` state)
2. The `useCompetitors` hook initialization (which loads competitors from API)
3. The render cycle that checks if `competitor` exists

On page refresh, the following sequence occurs:
1. Component mounts → `id` is empty string initially
2. `params` promise resolves → `id` is set via `setId(competitorId)`
3. `getCompetitorById(id)` is called → but `competitors` array is still empty (loading from API)
4. `competitor` is `undefined` because API hasn't returned yet
5. Render checks `if (id && !competitor)` → condition is TRUE
6. `notFound()` is called → 404 error thrown

The issue is that the code doesn't wait for the `CompetitorContext` to finish loading competitors before checking if the competitor exists. The `loading` state from the context is not being used to guard the 404 check.

## Solution Statement

Implement proper loading state handling in the competitor detail page:

1. **Guard the 404 check with loading state**: Don't call `notFound()` while competitors are still loading from the API
2. **Show loading UI**: Display a skeleton/loading state while waiting for data
3. **Only trigger 404 after loading completes**: Check for missing competitor only after `loading === false` from context

This ensures the page waits for the API response before deciding whether the competitor exists or not, preventing premature 404 errors during the data loading phase.

## Steps to Reproduce

1. Navigate to the competitors list page (`/dashboard/competitors`)
2. Click on any competitor to view their detail page
3. Wait for the page to fully load with all competitor details
4. Press F5 (Windows) or Cmd+R (Mac) to refresh the page
5. Observe the immediate 404 error in the browser console and on screen

**Alternative reproduction:**
1. Open a competitor detail page URL directly in a new tab: `http://localhost:3000/dashboard/competitors/2`
2. If competitors haven't been cached, observe 404 error
3. Error is more likely to occur on slower network connections or when the database has latency

## Root Cause Analysis

**Root Cause:** Race condition between async data loading and 404 validation logic.

**Detailed Analysis:**

1. **Component Initialization Flow:**
   ```typescript
   // Initial state
   const [id, setId] = useState<string>(''); // id = ''
   const { getCompetitorById, loading } = useCompetitors(); // loading = true, competitors = []
   const competitor = id ? getCompetitorById(id) : undefined; // competitor = undefined
   ```

2. **After params resolve:**
   ```typescript
   // params.then() callback executes
   setId(competitorId); // id = '2'
   // Component re-renders
   const competitor = getCompetitorById('2'); // competitors array still empty → undefined
   ```

3. **Premature validation:**
   ```typescript
   // Render cycle checks
   if (id && !competitor) { // '2' && !undefined → TRUE
     notFound(); // ❌ 404 error thrown BEFORE competitors finish loading
   }
   ```

4. **The `loading` state is ignored:**
   - `CompetitorContext` provides a `loading` boolean
   - This indicates whether the API call is in progress
   - The validation logic doesn't check `loading` before calling `notFound()`
   - Result: False positive 404 errors during normal loading

**Why it works on initial navigation:**
- When navigating from the competitors list, the `CompetitorContext` has already loaded competitors
- `competitors` array is pre-populated in context
- `getCompetitorById()` returns the competitor immediately
- No race condition occurs

**Why it fails on refresh:**
- Browser hard refresh clears React state
- `CompetitorContext` re-initializes with empty `competitors` array
- Fetches competitors from API (takes 100-500ms)
- During this time, validation logic incorrectly assumes competitor doesn't exist

**Code Location:**
File: `src/app/dashboard/competitors/[id]/page.tsx`
Lines: 194-201

```typescript
// Handle 404 if competitor not found
if (id && !competitor) {
  logger.warn('Competitor not found - returning 404', {
    correlationId,
    competitorId: id,
  });
  notFound(); // ❌ Called while loading=true
}
```

**Missing check:**
```typescript
// Should be:
if (!loading && id && !competitor) {
  // Only throw 404 after loading completes
  notFound();
}
```

## Relevant Files

### Files to Modify

- **`src/app/dashboard/competitors/[id]/page.tsx`** (PRIMARY FIX)
  - Line 31: Add `loading` to destructuring from `useCompetitors` hook
  - Lines 194-206: Guard 404 check with `!loading` condition
  - Lines 203-206: Return loading skeleton instead of `null` while loading
  - Purpose: Prevent premature 404 errors during data loading phase

- **`src/contexts/CompetitorContext.tsx`** (VERIFY - NO CHANGES NEEDED)
  - Already provides `loading` state in context
  - Already implements proper API fetching with loading states
  - Confirm loading state is correctly managed (lines 37-89)

- **`src/hooks/useCompetitors.tsx`** (VERIFY - NO CHANGES NEEDED)
  - Already returns full context including `loading` state
  - No changes required, just verify it exposes loading state

### New Files

None required. This is a pure logic fix.

## Step by Step Tasks

### Step 1: Add Loading State to Component
- Update line 31 in `src/app/dashboard/competitors/[id]/page.tsx`
- Add `loading` to the destructured values from `useCompetitors()` hook:
  ```typescript
  const { getCompetitorById, updateCompetitor, correlationId, loading } = useCompetitors();
  ```
- This exposes the loading state needed for proper validation

### Step 2: Guard 404 Check with Loading State
- Update the validation logic in `src/app/dashboard/competitors/[id]/page.tsx` (lines 194-201)
- Change from:
  ```typescript
  if (id && !competitor) {
    logger.warn('Competitor not found - returning 404', {
      correlationId,
      competitorId: id,
    });
    notFound();
  }
  ```
- To:
  ```typescript
  // Only show 404 after loading completes and competitor still not found
  if (!loading && id && !competitor) {
    logger.warn('Competitor not found - returning 404', {
      correlationId,
      competitorId: id,
    });
    notFound();
  }
  ```
- This prevents 404 errors while data is still loading

### Step 3: Add Loading UI Instead of Null Return
- Update the early return logic (lines 203-206)
- Change from:
  ```typescript
  if (!id || !competitor) {
    return null;
  }
  ```
- To:
  ```typescript
  // Show loading state while fetching data
  if (loading || !id || !competitor) {
    return (
      <div className="space-y-6 p-6">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded" />
          ))}
        </div>
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }
  ```
- Provides better UX with loading skeleton while data loads
- Prevents flash of empty content

### Step 4: Add Logging for Loading States
- Add debug logging after loading state is exposed
- Insert after line 94 (in the useEffect that logs competitor fetch):
  ```typescript
  useEffect(() => {
    if (loading) {
      logger.debug('Competitor data loading', {
        correlationId,
        competitorId: id,
      });
    } else if (competitor) {
      logger.debug('Competitor data fetched for detail page', {
        correlationId,
        competitorId: competitor.id,
        competitorName: competitor.name,
      });
    } else if (id) {
      logger.warn('Competitor not found in detail page', {
        correlationId,
        competitorId: id,
      });
    }
  }, [competitor, id, correlationId, loading]);
  ```
- Helps debug future loading-related issues

### Step 5: Test All Navigation Scenarios
- Test initial navigation from competitors list
- Test direct URL access in new tab
- Test page refresh (F5/Cmd+R)
- Test browser back/forward navigation
- Test with slow network (Chrome DevTools throttling)
- Verify no 404 errors in any scenario
- Verify loading skeleton appears correctly

### Step 6: Run Validation Commands
- Execute TypeScript compilation check
- Run linter to ensure code quality
- Build production bundle to verify no build errors
- Perform manual E2E testing of all navigation flows

## Validation Commands

Execute every command to validate the bug is fixed with zero regressions.

### Before Fix - Reproduce the Bug:
1. Start dev server: `pnpm dev`
2. Navigate to `http://localhost:3000/dashboard/competitors`
3. Click on any competitor
4. Press F5 to refresh
5. **Expected**: 404 error appears
6. Check console for `NEXT_HTTP_ERROR_FALLBACK;404` error

### After Fix - Verify Bug is Fixed:
1. Apply the code changes from steps 1-4
2. Restart dev server: `pnpm dev`
3. Navigate to `http://localhost:3000/dashboard/competitors`
4. Click on any competitor
5. Press F5 to refresh multiple times
6. **Expected**: Page loads correctly with loading skeleton → full content
7. **Expected**: No 404 errors in console
8. Open direct URL in new tab: `http://localhost:3000/dashboard/competitors/2`
9. **Expected**: Page loads correctly without 404
10. Enable slow 3G network in Chrome DevTools
11. Refresh page multiple times
12. **Expected**: Loading skeleton shows, then content loads (no 404)

### Automated Validation:
- `pnpm tsc --noEmit` - TypeScript compilation check for type safety
- `pnpm lint` - ESLint check for code quality
- `pnpm build` - Production build to verify no build errors

### Regression Testing:
Test all competitor detail page features still work:
- [ ] Overview cards display correctly
- [ ] Ad timeline loads and displays ads
- [ ] Analysis panel allows starting new analysis
- [ ] Insights dashboard shows metrics
- [ ] Reports list displays correctly
- [ ] Edit competitor dialog works
- [ ] Google Ads scrape dialog functions
- [ ] Task polling continues to work
- [ ] Page-level polling for active tasks works

## Notes

### Technical Context

1. **Next.js App Router Async Params:**
   - Next.js 15 uses async params: `params: Promise<{ id: string }>`
   - Requires `params.then()` to access route parameters
   - This async resolution creates timing challenges with React rendering

2. **React Context Loading Pattern:**
   - Context providers should expose loading state for consumers
   - Consumers must check loading state before validating data existence
   - Common pattern: `if (!loading && !data) → show error`

3. **notFound() Behavior:**
   - `notFound()` is a Next.js function that throws a special error
   - Triggers 404 error boundary, redirecting to 404 page
   - Cannot be undone once called - must be called judiciously
   - Should only be called for confirmed missing resources, not loading states

### Similar Patterns in Codebase

This loading state pattern should be applied to other detail pages:
- Ad detail pages (if they exist)
- Report detail pages
- Any page that loads data from context or API

### Why This Bug Was Introduced

The bug was likely introduced when:
1. Implementing the async analysis feature (recent changes)
2. Adding polling logic that triggers re-renders
3. Not testing page refresh scenarios thoroughly
4. Focusing on initial navigation (which worked) but missing refresh edge case

### Prevention for Future

To prevent similar bugs:
1. **Always check loading states** before validating data existence
2. **Test refresh scenarios** for all detail pages
3. **Use loading skeletons** instead of null returns during loading
4. **Log all state transitions** for easier debugging
5. **Add E2E tests** for page refresh scenarios
6. **Document timing requirements** in component comments

### Performance Considerations

The loading skeleton is lightweight and doesn't impact performance:
- Simple div elements with CSS animations
- No complex logic or API calls
- Renders for <500ms typically
- Improves perceived performance (shows progress vs blank screen)

### Accessibility

The loading skeleton should be enhanced with:
- `aria-busy="true"` attribute
- `role="status"` for screen readers
- `aria-label="Loading competitor details"`

This can be added as a future enhancement.
