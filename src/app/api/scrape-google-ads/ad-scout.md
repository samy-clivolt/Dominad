# Dominad Codebase Summary

  Dominad (originally named "mastra-canvas-starter") is an advanced AI-powered competitive intelligence platform for Google Ads
  advertisers. It's a comprehensive web application that helps marketers track competitors, analyze advertising strategies, and
  generate actionable insights using cutting-edge AI technology.

## 🎯 Core Purpose

  The platform enables digital marketers to:
  - Monitor competitor advertising campaigns across Google Ads and YouTube
  - Analyze ad creatives, landing pages, and video content with AI
  - Generate competitive intelligence reports
  - Track ad performance metrics and regional distribution
  - Create and preview Google Ads with AI assistance

## 🏗️ Technical Architecture

  Frontend Stack

  - Framework: Next.js 15 with App Router (React 19)
  - UI Components: shadcn/ui built on Radix UI primitives
  - Styling: Tailwind CSS 4 with custom DominAD theme
  - State Management: React Context API (CompetitorContext)
  - Forms: React Hook Form with Zod validation

## Backend & AI Integration

  - AI Agents: Mastra framework for orchestrating AI workflows
  - LLM Models:
    - OpenAI GPT-4o-mini for general analysis
    - Google Gemini for video analysis
  - Real-time AI: CopilotKit for interactive AI features
  - API Routes: Next.js API routes with TypeScript

## Database & Storage

  - Database: Supabase (PostgreSQL) - migrated from LibSQL/SQLite
  - ORM: Drizzle ORM for type-safe database operations
  - Authentication: Supabase Auth with SSR support
  - File Storage: Temporary /tmp storage for video processing

## External Services

  - Ad Scraping: Apify for Google Ads data extraction
  - Video Downloads: youtubei.js (pure JavaScript, no binary dependencies)
  - Landing Page Analysis: Firecrawl API
  - YouTube Metadata: YouTube Data API

## 📂 Project Structure

  dominad/
  ├── src/
  │   ├── app/                      # Next.js App Router pages
  │   │   ├── (auth)/               # Authentication pages (login/signup)
  │   │   ├── dashboard/            # Main dashboard application
  │   │   │   ├── competitors/      # Competitor tracking & detail views
  │   │   │   ├── reports/          # Analysis reports management
  │   │   │   └── agent/            # AI Canvas interface
  │   │   └── api/                  # API endpoints
  │   │       ├── ads/              # Ad CRUD operations
  │   │       ├── competitors/      # Competitor management
  │   │       ├── analyze-*/        # Various analysis endpoints
  │   │       └── scrape-google-ads/ # Apify integration
  │   │
  │   ├── components/               # React components
  │   │   ├── dashboard/            # Dashboard-specific components
  │   │   │   ├── ads/              # Ad-related components
  │   │   │   ├── competitor-detail/ # Competitor detail page components
  │   │   │   └── reports/          # Report display components
  │   │   ├── canvas/               # AI Canvas components
  │   │   ├── landing/              # Landing page components
  │   │   └── ui/                   # shadcn/ui components
  │   │
  │   ├── lib/                      # Core business logic
  │   │   ├── db/                   # Database layer
  │   │   │   ├── repositories/     # Repository pattern implementations
  │   │   │   └── schema.ts         # Drizzle schema definitions
  │   │   ├── analysis/             # AI analysis services
  │   │   ├── dashboard/            # Dashboard utilities
  │   │   ├── auth/                 # Authentication helpers
  │   │   └── logger/               # Logging infrastructure
  │   │
  │   └── mastra/                   # Mastra AI agent configuration
  │       ├── agents/               # AI agent definitions
  │       └── tools/                # Custom Mastra tools
  │
  ├── drizzle/                      # Database migrations
  ├── specs/                        # Feature specifications
  │   └── done/                     # Completed features archive
  ├── ai_docs/                      # AI agent documentation
  ├── scripts/                      # Utility scripts
  └── public/                       # Static assets

## 🗄️ Database Schema

  The application uses a normalized PostgreSQL database with the following main tables:

  1. competitors - Business competitors being tracked
  2. ad_creatives - Unique ad creatives from Apify
  3. ad_variations - Different versions of ads
  4. ad_region_stats - Regional performance metrics
  5. ad_insights - Aggregated metrics and trends
  6. analysis_tasks - AI analysis job tracking
  7. reports - Generated analysis reports
  8. report_ads - Many-to-many relationship between reports and ads

## 🔑 Key Features

### 1. Competitor Management

  - Full CRUD operations for competitor profiles
  - Google Advertiser ID integration
  - Real-time status tracking (Active/Inactive/Monitoring)
  - Bulk operations support

### 2. Ad Scraping & Analysis

  - Automated YouTube video ad scraping via Apify
  - Video download and analysis with AI
  - Landing page analysis with Firecrawl
  - Bulk analysis capabilities

### 3. AI-Powered Insights

  - Component-level ad analysis (headlines, CTAs, visuals)
  - Video content analysis with Google Gemini
  - Landing page optimization insights
  - Automated report generation

### 4. Interactive AI Canvas

  - Real-time Google Ads preview generator
  - Natural language ad creation
  - Strategy planning with visual cards
  - JSON/Visual view toggle

### 5. Reporting Dashboard

  - Comprehensive analysis reports
  - Multiple report types (Competitive, Market Research, Performance)
  - Export capabilities
  - Advanced filtering and sorting

## 🚀 Deployment & Infrastructure

  - Production: Optimized for Vercel serverless deployment
  - Video Processing: Works in serverless environment (no binaries needed)
  - Environment Variables:
    - Database: DATABASE_URL, SUPABASE_URL, SUPABASE_ANON_KEY
    - AI: OPENAI_API_KEY, GOOGLE_API_KEY
    - Services: APIFY_API_TOKEN, FIRECRAWL_API_KEY, YOUTUBE_API_KEY

## 📊 Current Status

  The project is in active development with:
  - ✅ Full database integration (Supabase)
  - ✅ Authentication system implemented
  - ✅ YouTube video ad scraping functional
  - ✅ AI analysis pipelines working
  - ✅ Production deployment on Vercel
  - 🚧 Some features in migration (seen in git status)
  - 📝 Extensive documentation and specs

## 🎨 Design System

  - Theme: Custom "DominAD" branding with dark mode support
  - Logo: Custom SVG logo assets
  - Components: Comprehensive shadcn/ui component library
  - Responsive: Mobile, tablet, and desktop layouts



