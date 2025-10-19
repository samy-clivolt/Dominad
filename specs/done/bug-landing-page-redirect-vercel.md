# Bug: Landing Page Redirects to Login on Vercel Deployment

## Bug Description
When accessing the root URL (`/`) on the Vercel deployment, users are immediately redirected to `/login` instead of seeing the landing page. This prevents new users from discovering the product and signing up.

**Expected Behavior:** The landing page (with hero section, AI search bar, and signup overlay) should be displayed at the root path `/`.

**Actual Behavior:** Users are redirected from `/` to `/dashboard` by middleware, which then triggers authentication check and redirects unauthenticated users to `/login`.

## Problem Statement
The middleware in `src/middleware.ts` unconditionally redirects all requests from `/` to `/dashboard` (line 16-18). This redirect happens before any authentication check, causing all users (authenticated or not) to be sent to `/dashboard`. Since the dashboard requires authentication via `requireAuth()`, unauthenticated users are then redirected to `/login`.

This creates a redirect chain: `/` → `/dashboard` → `/login`, completely bypassing the landing page.

## Solution Statement
Remove the hardcoded redirect from `/` to `/dashboard` in the middleware. The root path should serve the landing page (`src/app/page.tsx`) for unauthenticated users. Authenticated users can navigate to the dashboard via the "Get Started" or login buttons on the landing page.

## Steps to Reproduce
1. Deploy the application to Vercel (or any production environment)
2. Open a browser in incognito/private mode (to ensure no existing session)
3. Navigate to the root URL of the deployment (e.g., `https://dominad-9s4i5bot6-clivolts-projects.vercel.app`)
4. Observe that you land on `/login` instead of the landing page
5. Manually navigate to `/` - observe immediate redirect to `/login`

## Root Cause Analysis
The root cause is in `src/middleware.ts` at lines 15-18:

```typescript
// Redirect root path to dashboard
if (request.nextUrl.pathname === '/') {
  return NextResponse.redirect(new URL('/dashboard', request.url));
}
```

This logic was likely added during development when the dashboard was the primary entry point, but it conflicts with the new landing page design. The middleware runs on every request and forces the redirect before Next.js can serve the landing page component.

**Chain of events:**
1. User visits `/`
2. Middleware intercepts and redirects to `/dashboard`
3. Dashboard layout (`src/app/dashboard/layout.tsx`) calls `requireAuth()` (line 16)
4. `requireAuth()` checks for authenticated user via Supabase
5. No user found → `redirect('/login')` is called (line 32 in `src/lib/auth/session.ts`)
6. User ends up on `/login` page

This completely bypasses the intended landing page experience with the hero section, AI search bar, and signup overlay.

## Relevant Files
Use these files to fix the bug:

**src/middleware.ts** (PRIMARY FIX)
- Contains the problematic redirect logic at lines 15-18
- This is the only file that needs to be modified to fix the bug
- The redirect from `/` to `/dashboard` must be removed
- The correlation ID logic should remain intact

**src/app/page.tsx** (CONTEXT ONLY - NO CHANGES)
- Contains the landing page component with hero section and signup flow
- Should be served when users visit `/` without authentication
- Already properly designed with signup overlay on user interaction

**src/app/dashboard/layout.tsx** (CONTEXT ONLY - NO CHANGES)
- Contains `requireAuth()` call that properly protects dashboard routes
- This authentication check is correct and should remain
- Will continue to redirect unauthenticated users to `/login` when they try to access dashboard routes

**src/lib/auth/session.ts** (CONTEXT ONLY - NO CHANGES)
- Contains `requireAuth()` function that redirects to `/login`
- This is the correct behavior for protected routes
- No changes needed

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Remove hardcoded root redirect from middleware
- Open `src/middleware.ts`
- Delete lines 15-18 that contain the redirect logic for the root path
- Keep all other middleware logic intact (correlation ID generation, error handling, matcher config)
- Ensure the middleware still adds correlation ID headers to all requests

### Step 2: Verify local behavior
- Start the development server with `pnpm dev`
- In a browser incognito window, navigate to `http://localhost:3000`
- Verify the landing page loads (hero section, AI search bar, suggestion chips)
- Click the AI search bar send button and verify signup overlay appears
- Close the signup overlay and verify the page is still accessible
- Navigate to `/dashboard` and verify redirect to `/login` still works for unauthenticated users

### Step 3: Test authentication flow
- From the landing page, click "Log In" in the navigation
- Verify redirect to `/login` page
- After logging in, verify redirect to `/dashboard`
- While authenticated, navigate to `/` and verify the landing page loads (not dashboard)
- Log out and verify `/` still shows landing page

### Step 4: Deploy to Vercel and validate production
- Commit the changes with message: "fix: Remove hardcoded redirect from root to dashboard"
- Push to main branch (triggers automatic Vercel deployment)
- Wait for deployment to complete
- Open deployment URL in incognito mode
- Verify landing page loads at root path without redirects

## Validation Commands
Execute every command to validate the bug is fixed with zero regressions.

- `pnpm build` - Build the application to check for TypeScript/build errors
- `pnpm tsc --noEmit` - Type-check without emitting files to catch type errors
- `pnpm dev` - Start development server and manually test the routing behavior
- Visit `http://localhost:3000` in incognito - Landing page should load
- Visit `http://localhost:3000/dashboard` in incognito - Should redirect to `/login`
- Login and verify `/dashboard` loads correctly
- While authenticated, visit `http://localhost:3000` - Landing page should still load
- `vercel --prod` - Deploy to production (or wait for automatic deployment on push)
- Visit production URL in incognito - Landing page should load at root path

## Notes

### Why this is the minimal fix
- Only one file needs to be changed (`src/middleware.ts`)
- Only 4 lines need to be removed (the redirect logic)
- No new dependencies or libraries required
- No changes to authentication logic or protected routes
- The landing page already exists and is properly designed

### Why the redirect was problematic
The middleware redirect was added before the landing page was designed. At that time, `/dashboard` was likely the intended entry point. With the new landing page, this redirect prevents:
- New users from discovering the product
- Marketing campaigns from showing the landing page
- SEO from indexing the home page properly
- A/B testing different landing page variants

### Expected behavior after fix
- **Unauthenticated users visiting `/`**: See landing page with hero section and signup CTA
- **Authenticated users visiting `/`**: Can still see landing page (they can navigate to dashboard via buttons)
- **Any user visiting `/dashboard` without auth**: Redirected to `/login` (correct behavior via `requireAuth()`)
- **Authenticated users visiting `/dashboard`**: See dashboard (correct behavior)

### Alternative approaches considered (and rejected)
1. **Adding authentication check in middleware before redirect**: Too complex, duplicates logic, and doesn't solve the core issue
2. **Conditional redirect based on auth status**: Unnecessary complexity when we can simply remove the redirect
3. **Creating a separate `/home` route for landing page**: Breaks convention and SEO expectations
4. **Using router push on client side**: Doesn't solve server-side redirect issue

### Deployment considerations
- This is a pure routing fix with no database schema changes
- No environment variables need to be added or modified
- The fix will take effect immediately on deployment (no cache clearing needed)
- Existing authenticated users will not be affected
- No data migration or database changes required
