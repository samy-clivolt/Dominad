# Supabase Authentication with Next.js

This document combines key information from Supabase's Next.js authentication guides.

**Sources:**
- https://supabase.com/docs/guides/auth/quickstarts/nextjs
- https://supabase.com/docs/guides/auth/server-side/nextjs

---

## Quick Start Guide

### Overview
Configure Supabase authentication for Next.js applications using the App Router, with cookie-based authentication, TypeScript, and Tailwind CSS pre-configured.

### 1. Create a Supabase Project
Visit database.new to establish a new Supabase project. The default setup includes an auth.users table for storing user data, which can be verified via the SQL Editor.

**SQL Command:**
```sql
select * from auth.users;
```

### 2. Initialize Next.js Application
Use the create-next-app command with the with-supabase template:

```bash
npx create-next-app -e with-supabase
```

This template includes cookie-based authentication, TypeScript support, and Tailwind CSS styling.

### 3. Configure Environment Variables
Rename `.env.example` to `.env.local` and add your project credentials:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... or anon key
```

**Note on API Keys:** Supabase is transitioning to new key formats. During this period, both legacy `anon`/`service_role` keys and new publishable keys (format: `sb_publishable_xxx`) are supported. Access these from your project's API Keys settings page.

### 4. Start Development Server
```bash
npm run dev
```

Navigate to http://localhost:3000 to view the application. For user registration, visit http://localhost:3000/sign-up.

---

## Server-Side Authentication Setup

### Overview
This section covers implementing server-side authentication in Next.js using Supabase, supporting both App Router and Pages Router patterns.

### 1. Install Dependencies
Install the `@supabase/supabase-js` package and the helper `@supabase/ssr` package.

```bash
npm install @supabase/supabase-js @supabase/ssr
```

### 2. Environment Configuration
Create a `.env.local` file with:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

### 3. Create Supabase Clients
Two client types are needed:

**Client Component Client** - Runs in the browser for Client Components

**Server Component Client** - Operates server-side for Server Components, Server Actions, and Route Handlers

Place utility functions in `utils/supabase/` directory with separate files for each client type.

### 4. Middleware Setup
Create a `middleware.ts` file at the root of your project to handle token refresh and cookie management. The middleware:
- Refreshes Auth tokens via `supabase.auth.getUser()`
- Passes refreshed tokens to Server Components
- Updates browser cookies with new tokens

### 5. Authentication Flow
- Create login pages using Server Actions
- Implement email confirmation route handlers at `auth/confirm`
- Modify email templates to support server-side flows
- Access user information from Server Components

---

## Security Considerations

**Important:** Always use `supabase.auth.getUser()` for server-side protection rather than `getSession()`, as the former revalidates tokens with the Auth server on each call.

---

## Additional Resources
- Server-side authentication deep dive documentation
- Comprehensive Supabase authentication methods reference
