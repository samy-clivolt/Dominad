# Chore: Deploy Semi-Production Version to Vercel

## Chore Description
Deploy a semi-production version of the Dominad application to Vercel using the Vercel CLI. This deployment will serve as a staging/preview environment separate from local development. The deployment must properly configure:
- Next.js 15 application with App Router
- Environment variables for OpenAI, Apify, Firecrawl, YouTube API, and Supabase PostgreSQL
- Mastra agents integration with PostgreSQL storage
- Supabase authentication middleware
- Video file handling (public/videos directory)
- Database connection to Supabase PostgreSQL

## Relevant Files
Use these files to configure and validate the deployment:

- **package.json** - Contains build scripts and dependencies
  - Build script: `next build`
  - Start script: `next start`
  - All production dependencies are properly declared

- **next.config.ts** - Next.js configuration
  - Defines remote image patterns for Apify, YouTube thumbnails
  - Production-ready configuration

- **drizzle.config.ts** - Database configuration
  - PostgreSQL dialect configured
  - Uses DATABASE_URL environment variable

- **.env.example** - Template for required environment variables
  - OPENAI_API_KEY (required)
  - APIFY_API_TOKEN (optional)
  - FIRECRAWL_API_KEY (optional)
  - YOUTUBE_API_KEY (optional)
  - SUPABASE_URL (required)
  - SUPABASE_ANON_KEY (required)
  - DATABASE_URL (required - PostgreSQL connection string)
  - LOG_LEVEL (optional, defaults to 'info')
  - NODE_ENV (should be 'production' for deployment)

- **middleware.ts** - Supabase authentication middleware
  - Must run on Vercel edge runtime
  - Handles session management

- **src/mastra/index.ts** - Mastra configuration
  - Uses PostgresStore for agent storage
  - Requires DATABASE_URL environment variable

- **src/lib/db/schema.ts** - Database schema
  - PostgreSQL tables with user_id foreign keys
  - Requires active Supabase database

- **.gitignore** - Files excluded from git
  - .env files are ignored (correct)
  - .vercel directory will store deployment config

### New Files

- **vercel.json** (optional but recommended) - Vercel deployment configuration
  - Configure build settings
  - Set environment-specific settings
  - Define output directory caching

- **.vercelignore** (optional) - Additional files to exclude from deployment
  - Exclude development-only files
  - Exclude local database files

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Install Vercel CLI
- Install Vercel CLI globally if not already installed: `npm install -g vercel`
- Verify installation: `vercel --version`

### Step 2: Prepare Environment Configuration
- Review `.env.example` to identify all required environment variables
- Ensure you have access to the following credentials ready for Vercel configuration:
  - OPENAI_API_KEY (required for AI features)
  - SUPABASE_URL (required for database and auth)
  - SUPABASE_ANON_KEY (required for database and auth)
  - DATABASE_URL (required - PostgreSQL connection string from Supabase)
  - APIFY_API_TOKEN (optional - for Google Ads scraping)
  - FIRECRAWL_API_KEY (optional - for landing page analysis)
  - YOUTUBE_API_KEY (optional - for video metadata)
  - LOG_LEVEL (optional - set to 'info' or 'debug')
  - NODE_ENV (set to 'production')
- Note: Environment variables will be configured interactively during `vercel` deployment or via Vercel dashboard

### Step 3: Create Vercel Configuration Files
- Create `vercel.json` in project root with the following configuration:
  ```json
  {
    "buildCommand": "pnpm build",
    "devCommand": "pnpm dev",
    "installCommand": "pnpm install",
    "framework": "nextjs",
    "regions": ["iad1"],
    "outputDirectory": ".next",
    "env": {
      "NODE_ENV": "production"
    },
    "git": {
      "deploymentEnabled": true
    }
  }
  ```
- Create `.vercelignore` to exclude unnecessary files from deployment:
  ```
  # Development files
  .env.local
  .env.development
  dev.db*

  # Logs
  logs/
  *.log

  # Scripts (if not needed in production)
  scripts/

  # Specs and documentation
  specs/

  # Local development
  .mastra/
  .claude/

  # Videos (large files)
  public/videos/*.mp4
  public/videos/*.webm

  # Test files
  **/*.test.ts
  **/*.test.tsx
  **/*.spec.ts
  **/*.spec.tsx
  ```

### Step 4: Verify Build Locally
- Run local build to ensure no build errors: `pnpm build`
- Fix any TypeScript or build errors that appear
- Verify build output is created in `.next` directory

### Step 5: Login to Vercel
- Run: `vercel login`
- Follow authentication prompts (email or GitHub)
- Verify login successful

### Step 6: Deploy to Vercel (Preview)
- Run: `vercel` (without --prod flag for initial deployment)
- Answer interactive prompts:
  - Set up and deploy project: Yes
  - Which scope: Select your account/team
  - Link to existing project: No (first deployment)
  - Project name: `dominad` or custom name
  - Directory: `.` (current directory)
  - Override build settings: No (use vercel.json)
- Wait for deployment to complete
- Note the preview URL provided (e.g., `dominad-xxx.vercel.app`)

### Step 7: Configure Environment Variables via Vercel Dashboard
- Open the Vercel dashboard: https://vercel.com/dashboard
- Navigate to the deployed project
- Go to Settings → Environment Variables
- Add all required environment variables:
  - `OPENAI_API_KEY` (Production, Preview, Development)
  - `SUPABASE_URL` (Production, Preview, Development)
  - `SUPABASE_ANON_KEY` (Production, Preview, Development)
  - `DATABASE_URL` (Production, Preview, Development)
  - `NODE_ENV` = `production` (Production only)
  - `LOG_LEVEL` = `info` (Production, Preview, Development)
  - Optional: `APIFY_API_TOKEN`, `FIRECRAWL_API_KEY`, `YOUTUBE_API_KEY`
- Save all environment variables

### Step 8: Redeploy with Environment Variables
- Trigger a redeployment to apply environment variables: `vercel --force`
- Alternatively, go to Vercel dashboard → Deployments → Redeploy
- Wait for deployment to complete

### Step 9: Verify Deployment
- Open the deployed preview URL
- Test authentication flow (signup/login)
- Verify dashboard pages load (/dashboard/competitors, /dashboard/reports)
- Test AI canvas functionality (/)
- Check browser console for errors
- Verify database connectivity (competitors list should load)
- Test API routes (check Network tab in DevTools)

### Step 10: Deploy to Production (Optional)
- If preview deployment works correctly, deploy to production: `vercel --prod`
- This creates a production deployment at your custom domain or vercel.app domain
- Production deployment will use Production environment variables

### Step 11: Configure Custom Domain (Optional)
- In Vercel dashboard → Settings → Domains
- Add custom domain if desired
- Follow DNS configuration instructions
- Wait for DNS propagation

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `vercel --version` - Verify Vercel CLI is installed
- `pnpm build` - Ensure local build succeeds without errors
- `vercel ls` - List all deployments and verify project exists
- `vercel inspect <deployment-url>` - Inspect deployment details and environment variables
- Manual browser testing:
  - Visit deployment URL and verify homepage loads
  - Test authentication (signup/login flows)
  - Navigate to /dashboard/competitors and verify data loads
  - Navigate to /dashboard/reports and verify data loads
  - Test AI canvas at / and verify AI features work
  - Check browser DevTools console for errors
  - Test API endpoints via UI interactions

## Notes
- **Supabase Database**: Ensure your Supabase database has all migrations applied before deployment. Run `pnpm db:push` locally against your production Supabase database if needed.
- **Video Files**: The `public/videos` directory contains large video files that are gitignored. These won't be available in Vercel deployment. Consider using cloud storage (Supabase Storage, S3, Cloudinary) for video hosting in production.
- **Mastra Agent Storage**: The app uses PostgresStore for Mastra agents, which requires a PostgreSQL database. Ensure DATABASE_URL points to your Supabase PostgreSQL instance.
- **Environment Variables Security**: Never commit `.env` files. All secrets should be configured via Vercel dashboard.
- **Build Performance**: First deployment may take 3-5 minutes due to dependency installation and build process.
- **Serverless Functions**: Next.js API routes will run as Vercel serverless functions with a 10-second timeout on Hobby plan (60 seconds on Pro).
- **Edge Middleware**: The Supabase auth middleware runs on Vercel's edge network for low latency.
- **Cost Considerations**: Vercel Hobby plan is free for personal projects. Monitor usage for function invocations and bandwidth.
- **Deployment URL**: Preview deployments get unique URLs. Production deployment uses your project domain (e.g., `dominad.vercel.app`).
- **Git Integration**: After first deployment, Vercel automatically deploys on every git push to main branch. Preview deployments are created for pull requests.
- **Rollback**: Vercel allows instant rollbacks to previous deployments via the dashboard.
