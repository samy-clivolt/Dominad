# Feature: Supabase Authentication Integration

## Metadata
prompt: `Add authentification to this app, use the help of this doc : ai_docs/auth/supabase-auth-nextjs.md`

## Feature Description
Implement comprehensive user authentication and authorization using Supabase Auth for the Dominad platform. This feature will secure the application with email-based authentication, protect API routes and dashboard pages, and establish user-based data isolation. The implementation will follow Supabase's recommended patterns for Next.js App Router with server-side authentication, middleware-based session management, and cookie-based token refresh.

The authentication system will provide secure user registration, login, logout, and session management while integrating seamlessly with the existing PostgreSQL database infrastructure already connected to Supabase.

## User Story
As a **marketing professional or business owner**
I want to **securely access Dominad with my own account**
So that **I can privately track my competitors and manage my advertising intelligence data without unauthorized access**

## Problem Statement
Currently, the Dominad application has no authentication layer, meaning:
- Anyone with the URL can access all competitor data, reports, and analysis
- There's no user-based data isolation - all users see the same global data
- Sensitive competitive intelligence is exposed without protection
- API routes are completely open to unauthorized access
- No audit trail of who performed what actions
- Cannot implement user-specific features like saved searches, preferences, or team collaboration

## Solution Statement
Implement Supabase Authentication with Next.js App Router to provide:
1. **Server-side authentication** using `@supabase/ssr` for secure token management
2. **Middleware-based session refresh** to automatically maintain active sessions
3. **Protected routes** for both dashboard pages and API endpoints
4. **Email/password authentication** with email confirmation workflow
5. **User schema integration** linking competitors, reports, and analysis to specific users
6. **Redirect flows** for unauthenticated users to login/signup pages
7. **Session management** with automatic token refresh and logout functionality

## Relevant Files

### Existing Files to Modify
- **`src/lib/db/schema.ts`** - Add `userId` foreign keys to competitors, reports, and analysis_tasks tables for multi-tenant data isolation
- **`src/app/layout.tsx`** - Maintain as root layout with global providers
- **`src/app/dashboard/layout.tsx`** - Add authentication check and user session provider
- **`src/app/api/competitors/route.ts`** - Add authentication middleware and user-scoped queries
- **`src/app/api/reports/route.ts`** - Add authentication middleware and user-scoped queries
- **`src/app/api/analysis-tasks/route.ts`** - Add authentication middleware and user-scoped queries
- **`src/app/api/ads/route.ts`** - Add authentication middleware and user-scoped queries
- **`src/lib/db/repositories/competitors.ts`** - Update queries to filter by userId
- **`src/lib/db/repositories/reports.ts`** - Update queries to filter by userId
- **`src/lib/db/repositories/analysis-tasks.ts`** - Update queries to filter by userId
- **`src/components/dashboard/Sidebar.tsx`** - Add user profile display and logout button
- **`.env.example`** - Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY placeholders (already present)

### New Files to Create

#### Authentication Utilities
- **`src/lib/supabase/client.ts`** - Client-side Supabase client for Client Components (browser)
- **`src/lib/supabase/server.ts`** - Server-side Supabase client for Server Components, Route Handlers, Server Actions
- **`src/lib/supabase/middleware.ts`** - Helper for middleware token refresh
- **`src/lib/auth/session.ts`** - Utility functions to get current user session and validate authentication

#### Middleware
- **`middleware.ts`** - Root middleware for automatic token refresh and route protection

#### Authentication Pages
- **`src/app/(auth)/login/page.tsx`** - Login page with email/password form
- **`src/app/(auth)/signup/page.tsx`** - Sign-up page with email/password form
- **`src/app/(auth)/layout.tsx`** - Shared layout for auth pages with centered design
- **`src/app/auth/confirm/route.ts`** - Email confirmation callback handler
- **`src/app/auth/callback/route.ts`** - OAuth callback handler (for future OAuth support)

#### Components
- **`src/components/auth/LoginForm.tsx`** - Reusable login form with validation
- **`src/components/auth/SignupForm.tsx`** - Reusable signup form with validation
- **`src/components/auth/UserNav.tsx`** - User avatar dropdown with logout in dashboard sidebar

#### Database Migration
- **`src/lib/db/migrations/add-user-auth.ts`** - Migration script to add userId columns and foreign keys

## Implementation Plan

### Phase 1: Foundation (Authentication Infrastructure)
Set up Supabase Auth clients, middleware, and utility functions following Supabase's Next.js SSR patterns. This establishes the authentication layer without disrupting existing functionality.

**Steps:**
1. Install `@supabase/ssr` package (note: `@supabase/supabase-js` is already installed)
2. Create Supabase client utilities for browser, server, and middleware contexts
3. Implement middleware for automatic token refresh across all routes
4. Create session utility functions to get authenticated user

### Phase 2: Core Implementation (UI and Routes)
Build authentication pages, forms, and email confirmation flow. Users can register, login, and manage sessions.

**Steps:**
1. Create login and signup pages with email/password forms
2. Implement Server Actions for authentication (login, signup, logout)
3. Create email confirmation route handler (`/auth/confirm`)
4. Build user navigation component with logout functionality
5. Style authentication pages to match existing design system

### Phase 3: Integration (Data Isolation and Protection)
Integrate authentication with existing data models, API routes, and repositories to enable user-scoped data access and route protection.

**Steps:**
1. Update database schema to add `userId` columns to relevant tables
2. Create and run migration to alter existing tables
3. Modify repositories to filter queries by authenticated user
4. Add authentication middleware to all API routes
5. Protect dashboard routes with authentication checks
6. Update dashboard layout to display user info and logout button
7. Implement redirect logic for unauthenticated access attempts

## Step by Step Tasks

### 1. Install Dependencies
- Run `pnpm add @supabase/ssr` to install the SSR helpers package
- Verify `@supabase/supabase-js` is already installed in package.json

### 2. Create Supabase Client Utilities
- Create `src/lib/supabase/client.ts` for browser-based Client Components
- Create `src/lib/supabase/server.ts` for Server Components and Route Handlers
- Create `src/lib/supabase/middleware.ts` for middleware token refresh
- Ensure proper TypeScript types and error handling

### 3. Implement Root Middleware
- Create `middleware.ts` in project root
- Configure middleware to refresh auth tokens on every request
- Set up matcher to apply middleware to protected routes
- Pass refreshed auth session to Server Components via request

### 4. Create Authentication Utilities
- Create `src/lib/auth/session.ts` with `getSession()` and `requireAuth()` helpers
- Implement `getSession()` using `supabase.auth.getUser()` for secure server-side validation
- Implement `requireAuth()` to throw error or redirect if not authenticated

### 5. Build Login Page
- Create `src/app/(auth)/login/page.tsx` with login UI
- Create `src/components/auth/LoginForm.tsx` with React Hook Form and Zod validation
- Implement Server Action for email/password login in login form
- Add error handling for invalid credentials
- Redirect to `/dashboard` on successful login

### 6. Build Signup Page
- Create `src/app/(auth)/signup/page.tsx` with registration UI
- Create `src/components/auth/SignupForm.tsx` with validation
- Implement Server Action for user registration
- Show email confirmation message after signup
- Configure redirect to `/dashboard` after email confirmation

### 7. Create Auth Layout
- Create `src/app/(auth)/layout.tsx` for centered authentication pages
- Style with existing Tailwind classes for consistency
- Add logo/branding to match dashboard

### 8. Implement Email Confirmation Handler
- Create `src/app/auth/confirm/route.ts` Route Handler
- Extract token from URL query parameters
- Verify token with Supabase Auth
- Redirect to `/dashboard` on success, `/login` on failure

### 9. Update Database Schema
- Add `userId text` column to `competitors` table with foreign key to `auth.users(id)`
- Add `userId text` column to `reports` table with foreign key to `auth.users(id)`
- Add `userId text` column to `analysisTasks` table with foreign key to `auth.users(id)`
- Create indexes on new `userId` columns for query performance
- Update TypeScript types to reflect new schema

### 10. Create Database Migration
- Create migration script in `src/lib/db/migrations/add-user-auth.ts`
- Write SQL to add `userId` columns with NOT NULL constraint
- Add foreign key constraints referencing `auth.users(id)` with CASCADE delete
- Create indexes for performance
- Add script to package.json: `"db:migrate-auth": "tsx src/lib/db/migrations/add-user-auth.ts"`

### 11. Update Competitors Repository
- Modify `src/lib/db/repositories/competitors.ts` to add `userId` filter to all SELECT queries
- Update `create()` method to include `userId` from session
- Update `update()` and `delete()` methods to verify ownership via `userId`
- Add error handling for unauthorized access attempts

### 12. Update Reports Repository
- Modify `src/lib/db/repositories/reports.ts` to add `userId` filter
- Update CRUD operations to include user ownership validation
- Ensure users can only access their own reports

### 13. Update Analysis Tasks Repository
- Modify `src/lib/db/repositories/analysis-tasks.ts` to add `userId` filter
- Update CRUD operations to include user ownership validation
- Ensure users can only access their own analysis tasks

### 14. Protect Competitors API Routes
- Update `src/app/api/competitors/route.ts` to call `requireAuth()` at the top of each handler
- Extract `userId` from session
- Pass `userId` to repository methods
- Return 401 Unauthorized if authentication fails

### 15. Protect Reports API Routes
- Update `src/app/api/reports/route.ts` to call `requireAuth()`
- Add user session extraction
- Filter reports by authenticated user
- Handle authentication errors

### 16. Protect Analysis Tasks API Routes
- Update `src/app/api/analysis-tasks/route.ts` to call `requireAuth()`
- Add user session extraction
- Filter tasks by authenticated user

### 17. Protect Ads API Routes
- Update `src/app/api/ads/route.ts` to verify user owns parent competitor
- Fetch competitor with userId check before returning ads
- Return 403 Forbidden if user doesn't own the competitor

### 18. Protect Additional API Routes
- Audit all remaining API routes (`/api/scrape-google-ads`, `/api/analyze-ads`, etc.)
- Add authentication middleware to protected routes
- Allow public routes (like `/api/copilotkit`) to remain open if needed

### 19. Protect Dashboard Routes
- Update `src/app/dashboard/layout.tsx` to call `requireAuth()`
- Redirect to `/login` if user is not authenticated
- Pass user session to children components via React Context if needed

### 20. Create User Navigation Component
- Create `src/components/auth/UserNav.tsx` with user avatar and dropdown
- Display user email from session
- Add "Logout" button that calls logout Server Action
- Style with existing UI components (DropdownMenu, Avatar, etc.)

### 21. Update Dashboard Sidebar
- Modify `src/components/dashboard/Sidebar.tsx` to import and display `UserNav`
- Position user navigation at bottom of sidebar
- Show user email and logout option

### 22. Implement Logout Functionality
- Create logout Server Action in `src/lib/auth/actions.ts`
- Call `supabase.auth.signOut()`
- Redirect to `/login` after successful logout
- Clear all cookies and session data

### 23. Update Environment Variables
- Verify `.env.example` has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (already present)
- Document required environment variables for authentication
- Update README.md with authentication setup instructions

### 24. Add Error Handling
- Implement user-friendly error messages for authentication failures
- Add toast notifications for login/logout/signup actions
- Handle edge cases: expired tokens, invalid credentials, network errors

### 25. Test Authentication Flow
- Test signup flow with email confirmation
- Test login with valid and invalid credentials
- Test logout and session termination
- Verify middleware refreshes tokens correctly
- Test protected routes redirect to login when unauthenticated
- Verify data isolation: users can only see their own data

## Testing Strategy

### Unit Tests
- **Supabase Client Utilities**: Test client creation for browser, server, and middleware contexts
- **Session Helpers**: Test `getSession()` and `requireAuth()` with mocked Supabase responses
- **Logout Action**: Test Server Action clears session and redirects correctly
- **Repository Methods**: Test user-scoped queries filter data correctly by userId

### Integration Tests
- **Authentication Flow**: End-to-end test of signup → email confirm → login → access dashboard
- **Protected Routes**: Test unauthenticated requests are redirected to login
- **API Authentication**: Test API routes return 401 for unauthenticated requests
- **Data Isolation**: Test users can only access their own competitors, reports, and tasks
- **Token Refresh**: Test middleware successfully refreshes expired tokens

### Edge Cases
- User tries to access another user's competitor via direct URL or API call
- User's session expires during active use (should auto-refresh via middleware)
- User signs up but never confirms email (should not be able to login)
- User tries to delete a competitor they don't own
- User logs out while API request is in-flight
- Concurrent login sessions from different devices
- Password reset flow (implement in future iteration)
- Email already exists during signup

## Acceptance Criteria

1. ✅ Users can sign up with email and password
2. ✅ Email confirmation link is sent after signup
3. ✅ Users can login with valid credentials
4. ✅ Invalid login attempts show clear error messages
5. ✅ Dashboard routes are protected - unauthenticated users are redirected to `/login`
6. ✅ API routes are protected - return 401 Unauthorized for unauthenticated requests
7. ✅ Competitors are scoped to the logged-in user - users only see their own competitors
8. ✅ Reports are scoped to the logged-in user
9. ✅ Analysis tasks are scoped to the logged-in user
10. ✅ Users can logout and session is fully cleared
11. ✅ Middleware automatically refreshes auth tokens on every request
12. ✅ User email is displayed in dashboard sidebar
13. ✅ Logout button is accessible from dashboard sidebar
14. ✅ Attempting to access another user's data returns 403 Forbidden
15. ✅ Database schema includes userId foreign keys with proper constraints
16. ✅ All existing functionality works after authentication is implemented

## Validation Commands

Execute these commands to validate the feature is complete:

- `pnpm tsc --noEmit` - Verify no TypeScript errors exist
- `pnpm lint` - Ensure code follows linting standards
- `pnpm build` - Confirm application builds successfully
- `pnpm db:generate` - Generate new Drizzle migrations after schema changes
- `pnpm db:push` - Apply schema changes to database
- `pnpm db:migrate-auth` - Run authentication migration to add userId columns

### Manual Testing Checklist
1. Visit `http://localhost:3000/dashboard` while logged out → redirects to `/login`
2. Click "Sign Up" → fill form → verify email confirmation message shown
3. Check email inbox → click confirmation link → verify redirect to `/dashboard`
4. Login with created account → verify dashboard loads with empty state (no competitors yet)
5. Add a competitor → logout → login as different user → verify first user's competitor is not visible
6. Test logout button → verify redirect to `/login` and cannot access `/dashboard` anymore
7. Test invalid login credentials → verify error message displays
8. Attempt to access API route directly (e.g., `GET /api/competitors`) without auth → verify 401 response

## Notes

### Future Enhancements
- **Password Reset Flow**: Add forgot password functionality with email-based reset
- **OAuth Providers**: Add Google, GitHub, or other OAuth login options
- **Team Collaboration**: Add organizations/teams with role-based access control (Owner, Admin, Member)
- **API Key Authentication**: Allow API access via bearer tokens for programmatic access
- **Two-Factor Authentication**: Add optional 2FA for enhanced security
- **Session Management**: Display active sessions and allow remote logout
- **Audit Logs**: Track user actions (login, data changes, deletions) for compliance

### Security Considerations
- Always use `supabase.auth.getUser()` on server-side (not `getSession()`) to revalidate tokens with Auth server
- Store session tokens in HTTP-only cookies (handled automatically by `@supabase/ssr`)
- Never expose `service_role` key in client-side code
- Use Row Level Security (RLS) policies in Supabase for defense-in-depth (optional, but recommended)
- Implement rate limiting on authentication endpoints to prevent brute force attacks (future enhancement)

### Database Migration Strategy
- Existing data in competitors, reports, and analysis_tasks tables will need a `userId` value
- Migration script should handle existing rows by either:
  - Creating a default "admin" user and assigning all existing data to it, OR
  - Requiring manual data assignment before migration (safest approach)
- Ensure backups are taken before running migration
- Test migration on development database before applying to production

### Email Configuration
- Configure Supabase email templates in Supabase Dashboard > Authentication > Email Templates
- Customize email confirmation and password reset templates with DominAD branding
- Set redirect URLs to match production domain (e.g., `https://dominad.app/auth/confirm`)
- For development, use `http://localhost:3000/auth/confirm`

### Dependencies Already Installed
- `@supabase/supabase-js` (v2.75.0) - Core Supabase client ✅
- Need to install: `@supabase/ssr` - Server-side rendering helpers

### Environment Variables Required
Update `.env.local`:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.xxxxx.supabase.co:5432/postgres
```

### Supabase Configuration
- Enable Email Auth provider in Supabase Dashboard > Authentication > Providers
- Configure Site URL to `http://localhost:3000` for development
- Add redirect URLs: `http://localhost:3000/auth/confirm`, `http://localhost:3000/auth/callback`
- Disable email confirmations for development (optional) or use Supabase Inbucket for testing

### Performance Considerations
- Add database indexes on `userId` columns for fast query performance
- Use connection pooling (already configured in `src/lib/db/client.ts`)
- Cache user session data where appropriate to reduce Supabase API calls
- Consider implementing Redis session store for high-traffic scenarios (future optimization)
