# Bug: NEXT_REDIRECT Error During Logout

## Bug Description
When a user logs out from the dashboard, a console error is being logged to the client-side error reporter with the message "Logout error:" followed by `{\"digest\":\"NEXT_REDIRECT;push;/login;307;\"}`. This error appears in the development server logs via the `/api/log-client-error` endpoint. The logout functionality works correctly (user is redirected to `/login`), but the redirect mechanism is being incorrectly caught and logged as an error.

**Symptoms:**
- Console error logged on dashboard during logout
- Error message: "Logout error:" with NEXT_REDIRECT digest
- Error sent to server logging endpoint
- User IS successfully redirected to login page (functionality works)

**Expected behavior:**
- User logs out and is redirected to login page without any error being logged
- No console errors should appear during normal logout flow

**Actual behavior:**
- NEXT_REDIRECT is being caught in the try/catch block in UserNav.tsx
- The redirect error is logged to console via `console.error('Logout error:', error)`
- Console interceptor captures this and sends it to the server as a client error
- This creates noise in the development logs for what is actually normal Next.js redirect behavior

## Problem Statement
The `logout()` server action uses Next.js `redirect()` function which throws a special `NEXT_REDIRECT` error to signal a redirect. This is intentional Next.js behavior, not an actual error. However, the logout handler in `UserNav.tsx` wraps the `logout()` call in a try/catch block, which catches the NEXT_REDIRECT error and logs it as if it were a real error. This causes:

1. Unnecessary error logging to the console
2. False error reports sent to the server logging API
3. Noise in development logs making real errors harder to spot
4. Confusion about whether logout is working correctly

## Solution Statement
Filter out NEXT_REDIRECT errors from being logged by:
1. Adding a filter in the console interceptor to detect and exclude NEXT_REDIRECT digest patterns
2. Removing the try/catch from the logout handler since redirect() needs to throw to work properly
3. OR using Next.js's `isRedirectError()` helper to detect and re-throw redirect errors without logging them

The recommended approach is **Solution 1** (filtering in console interceptor) because it handles NEXT_REDIRECT errors globally across the application, not just for logout, and prevents similar issues in other parts of the codebase.

## Steps to Reproduce
1. Start the development server with `pnpm dev`
2. Log in to the application (go to `/login` and authenticate)
3. Navigate to any page in the dashboard (e.g., `/dashboard`)
4. Click the user avatar in the top right corner
5. Click "Log out" from the dropdown menu
6. Observe the development server console logs
7. See the error message: `🔴 [CONSOLE ERROR]` with "Logout error:" and NEXT_REDIRECT digest
8. Notice the user is successfully redirected to `/login` despite the error log

## Root Cause Analysis
The root cause is a combination of two factors:

**Primary cause:**
- The `UserNav.tsx` component's `handleLogout` function (line 24-32) wraps the `await logout()` call in a try/catch block
- When `logout()` calls `redirect('/login')` in `/src/lib/auth/actions.ts:51`, Next.js throws a special error with digest `NEXT_REDIRECT` to signal the redirect
- This is intentional Next.js behavior - `redirect()` must throw to interrupt the normal execution flow
- The catch block catches this thrown error and logs it with `console.error('Logout error:', error)` (line 29)

**Secondary cause:**
- The console interceptor in `/src/lib/logger/console-interceptor.ts` (line 133-192) intercepts all `console.error()` calls
- It does not filter out NEXT_REDIRECT errors
- The interceptor sends the error to the server via `sendErrorToServer()` (line 157-168)
- This creates noise in the development logs for what is actually normal Next.js redirect behavior

**Why this happens:**
- Next.js `redirect()` function throws errors by design to halt execution
- Try/catch blocks around server actions that use `redirect()` will always catch these errors
- The NEXT_REDIRECT error is not a true error - it's a control flow mechanism
- Without filtering, any code that catches and logs errors around redirects will create false error reports

## Relevant Files
Use these files to fix the bug:

- **`/src/lib/logger/console-interceptor.ts`** (Lines 39-56, 133-192)
  - Contains the `shouldFilter()` function that determines which console messages to filter
  - Contains the `console.error` override that intercepts error logging
  - Needs modification to detect and filter NEXT_REDIRECT error patterns
  - Currently filters Next.js compilation messages but not redirect errors

- **`/src/components/auth/UserNav.tsx`** (Lines 24-32)
  - Contains the `handleLogout` function with try/catch block
  - Logs the NEXT_REDIRECT error as "Logout error:"
  - Could be simplified to remove error handling since redirect throws by design

- **`/src/lib/auth/actions.ts`** (Lines 41-52)
  - Contains the `logout()` server action that calls `redirect('/login')`
  - This is working correctly - no changes needed here
  - Demonstrates the pattern of server actions using redirect()

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Add NEXT_REDIRECT filter to console interceptor
- Update the `shouldFilter()` function in `/src/lib/logger/console-interceptor.ts`
- Add pattern detection for NEXT_REDIRECT digest errors
- Check if any argument contains the string "NEXT_REDIRECT" or has a digest property with "NEXT_REDIRECT"
- Return `true` to filter out these errors from being logged
- This will prevent NEXT_REDIRECT errors from being sent to the server logger

### 2. Clean up logout error handling
- Remove the try/catch block from `handleLogout()` in `/src/components/auth/UserNav.tsx`
- Remove the `loading` state since it won't be useful (redirect interrupts execution)
- Simplify the function to just call `await logout()` directly
- Remove the `disabled={loading}` prop from the logout button
- This makes the code cleaner and more aligned with Next.js redirect behavior

### 3. Verify the fix works correctly
- Start the development server
- Test the logout functionality
- Confirm no console errors appear in browser
- Confirm no error logs appear in the development server console
- Confirm user is still successfully redirected to login page
- Test that real errors are still properly logged (not filtered)

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm dev` - Start the development server and manually test logout flow
- Manual test: Log in, navigate to dashboard, click logout, verify no errors in console or server logs
- Manual test: Trigger a real error (e.g., network failure) and verify it still gets logged correctly
- `pnpm tsc --noEmit` - Verify no TypeScript errors were introduced
- `pnpm build` - Ensure the application builds successfully with the changes

## Notes
- This is a **false positive error** - logout functionality is working correctly
- Next.js `redirect()` throws errors by design - this is documented behavior
- The fix prevents noise in development logs without breaking any functionality
- Consider applying similar filtering for other Next.js internal mechanisms if they cause false errors
- This pattern (filtering in console interceptor) is better than fixing individual try/catch blocks because:
  - It handles NEXT_REDIRECT globally across the entire application
  - It prevents similar issues in other parts of the codebase
  - It centralizes error filtering logic in one place
- Alternative approaches considered:
  - Using `isRedirectError()` from Next.js and re-throwing (requires more code changes)
  - Removing all try/catch blocks around server actions (too aggressive)
  - Adding NEXT_REDIRECT to filterPatterns in console interceptor (chosen solution - most maintainable)
