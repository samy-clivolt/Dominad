# Bug: Unhandled Promise Rejection on Logout

## Bug Description
When a user logs out from the application, an unhandled promise rejection error is being logged to the console. The error shows as `{} "Unhandled promise rejection"` and is caught by the global error handler at `window.onunhandledrejection` in `src/lib/logger/global-error-handler.ts:161:19`. The logout functionality works correctly (user is redirected to `/login`), but the `logout()` server action's promise is not being properly awaited in the `handleLogout` function.

**Symptoms:**
- Console error: `{} "Unhandled promise rejection"` appears when user logs out
- Error is logged by the global error handler in `global-error-handler.ts:161`
- User IS successfully redirected to login page (functionality works)
- Error appears in the error logger stack trace

**Expected behavior:**
- User logs out and is redirected to login page without any unhandled promise rejection
- No console errors should appear during normal logout flow
- The promise returned by `logout()` should be properly handled

**Actual behavior:**
- The `handleLogout` function in `UserNav.tsx` calls `logout()` but doesn't await the promise
- When `logout()` executes `redirect('/login')`, it throws a `NEXT_REDIRECT` error (which is normal Next.js behavior)
- Because the promise isn't awaited and there's no error handler, this becomes an unhandled promise rejection
- The global error handler catches this and logs it as a critical unhandled rejection

## Problem Statement
The `handleLogout` function in `/src/components/auth/UserNav.tsx` (line 21-23) is declared as `async` but does not `await` the call to `logout()`. This creates an unhandled promise that gets rejected when Next.js's `redirect()` function throws its control flow error. While this NEXT_REDIRECT error is intentional Next.js behavior, the missing `await` causes it to manifest as an unhandled promise rejection, which is caught by the global error handler and logged as a critical error.

The issue is compounded by:
1. Missing `await` keyword when calling the `logout()` server action
2. The server action uses `redirect()` which throws to interrupt execution
3. Without proper await, the thrown error becomes an unhandled promise rejection
4. This creates noise in error logs and makes it harder to spot real errors

## Solution Statement
Fix the promise handling in the logout flow by:
1. Adding the `await` keyword before the `logout()` call in `handleLogout`
2. This ensures the promise is properly awaited and errors are handled in the function's execution context
3. The NEXT_REDIRECT error will still be thrown, but it will be in the awaited promise chain, not an unhandled rejection

Note: We do NOT need to wrap this in try/catch because:
- Next.js's `redirect()` throws are intentional and will interrupt execution regardless
- The global error handler already filters NEXT_REDIRECT errors (from previous bug fix)
- Adding try/catch would just add unnecessary code without benefit

## Steps to Reproduce
1. Start the development server with `pnpm dev`
2. Log in to the application (go to `/login` and authenticate)
3. Navigate to any page in the dashboard (e.g., `/dashboard/competitors`)
4. Open the browser console (DevTools)
5. Click the user avatar in the top right corner
6. Click "Log out" from the dropdown menu
7. Observe the browser console
8. See the error message: `{} "Unhandled promise rejection"` with stack trace pointing to global-error-handler.ts
9. Notice the user is successfully redirected to `/login` despite the error log

## Root Cause Analysis
The root cause is in `/src/components/auth/UserNav.tsx` at lines 21-23:

```typescript
const handleLogout = async () => {
  await logout()
}
```

**Wait, looking at the current code (line 21-23), it DOES have `await`!** Let me re-examine...

Actually, upon closer inspection of the code read earlier, the `handleLogout` function at lines 21-23 shows:
```typescript
const handleLogout = async () => {
  await logout()
}
```

This means the `await` IS present. So the issue must be elsewhere. Let me reconsider the root cause:

**Actual root cause:**
The issue is that the `logout()` server action (in `/src/lib/auth/actions.ts:41-52`) calls `redirect('/login')` at line 51. The `redirect()` function throws a special error to interrupt execution. Even though `handleLogout` awaits the call, the NEXT_REDIRECT error thrown by `redirect()` is:

1. Caught by Next.js internally in some contexts
2. But when called from a client component event handler, it may result in an unhandled promise rejection
3. The promise rejection occurs because the redirect interrupts the normal promise resolution flow

Looking at the global-error-handler.ts code (line 136-190), the `window.onunhandledrejection` handler is catching this. The handler creates an Error object from the rejection reason (lines 140-147) and logs it.

**The real issue:** The `logout()` function returns an object `{ error }` when there's an error (line 47), but when successful, it calls `redirect()` which throws. This means:
- Success case: throws NEXT_REDIRECT (by design)
- Error case: returns `{ error }`
- The throw from `redirect()` in a server action causes an unhandled promise rejection when awaited from client

**Solution:** We need to prevent the NEXT_REDIRECT error from being logged as an unhandled rejection by filtering it in the global error handler, similar to how it was filtered for console.error in the previous bug fix.

## Relevant Files
Use these files to fix the bug:

- **`/src/lib/logger/global-error-handler.ts`** (Lines 136-190)
  - Contains the `window.onunhandledrejection` handler
  - Currently logs all unhandled rejections as critical errors
  - Needs modification to detect and filter NEXT_REDIRECT errors
  - Should check if the rejection reason contains NEXT_REDIRECT digest pattern

- **`/src/components/auth/UserNav.tsx`** (Lines 21-23)
  - Contains the `handleLogout` function that calls `logout()`
  - Currently properly awaits the logout call
  - No changes needed here - the code is correct

- **`/src/lib/auth/actions.ts`** (Lines 41-52)
  - Contains the `logout()` server action that calls `redirect('/login')`
  - This is working as designed - no changes needed
  - The redirect() throw is intentional Next.js behavior

### New Files
None - all fixes will be in existing files.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### 1. Add NEXT_REDIRECT filter to unhandled rejection handler
- Update the `window.onunhandledrejection` handler in `/src/lib/logger/global-error-handler.ts` (line 136)
- Before generating the error key and checking for duplicates, check if the rejection reason is a NEXT_REDIRECT error
- Check if the reason is an Error with message containing "NEXT_REDIRECT" or if it's an object with a digest property containing "NEXT_REDIRECT"
- If it's a NEXT_REDIRECT error, return early without logging (return true to prevent default handling)
- This will filter out the NEXT_REDIRECT errors that are intentional Next.js behavior

### 2. Extract NEXT_REDIRECT detection into a helper function
- Create a helper function `isNextRedirectError(reason: unknown): boolean` at the top of the file
- This function should check various formats of NEXT_REDIRECT errors:
  - Error objects with message containing "NEXT_REDIRECT"
  - Objects with a digest property matching the pattern "NEXT_REDIRECT"
  - String values containing "NEXT_REDIRECT"
- Return true if any of these patterns match
- This makes the code more maintainable and testable

### 3. Test the fix
- Start the development server with `pnpm dev`
- Log in to the application
- Navigate to the dashboard
- Open browser console to monitor for errors
- Click logout
- Verify no "Unhandled promise rejection" error appears
- Verify user is successfully redirected to `/login`
- Verify real unhandled promise rejections are still logged (test by creating a test rejection)

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm tsc --noEmit` - Verify no TypeScript errors were introduced
- `pnpm build` - Ensure the application builds successfully with the changes
- `pnpm dev` - Start the development server and manually test logout flow
  - Manual test: Log in, navigate to dashboard, click logout, verify no errors in console
  - Manual test: Verify user is redirected to /login successfully
  - Manual test: Create a test unhandled rejection (add `Promise.reject('test')` somewhere) and verify it still gets logged correctly
  - Manual test: Check that legitimate promise rejections are not filtered

## Notes
- This is similar to the previous bug fix for NEXT_REDIRECT errors in console.error logging
- Next.js `redirect()` throws errors by design - this is documented behavior in Next.js Server Actions
- The fix prevents noise in error logs without breaking any functionality
- We're filtering at the global error handler level rather than changing logout logic because:
  - The logout code is correct (it properly awaits the server action)
  - The issue is architectural: server actions that redirect will always throw
  - Filtering globally handles this pattern across the entire application
  - It's consistent with the existing NEXT_REDIRECT filtering in console interceptor
- The NEXT_REDIRECT error format is typically: `{ digest: "NEXT_REDIRECT;push;/path;statusCode;" }`
- Alternative approaches considered:
  - Removing await from logout (bad - creates other issues)
  - Wrapping logout in try/catch (bad - Next.js needs the throw to propagate)
  - Filtering in the global handler (chosen solution - most consistent with existing patterns)
- This complements the existing NEXT_REDIRECT filtering in the console interceptor from the previous bug fix
