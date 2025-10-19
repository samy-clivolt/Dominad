# Chore: Comprehensive README.md Update with Architecture Diagrams and Code Documentation

## Chore Description
Create a completely updated and comprehensive version of the README.md file that includes:
1. **ASCII architecture diagrams** showing the complete system architecture, data flow, and component relationships
2. **Detailed explanations** of how the code works at each layer (frontend, backend, database, AI agents)
3. **Integration documentation** for all external services (Supabase, Apify, OpenAI, Gemini, Firecrawl)
4. **Database schema documentation** with table relationships and data models
5. **API route documentation** with endpoints, authentication, and data flows
6. **Component architecture** showing the React component hierarchy and state management
7. **AI agent system documentation** explaining Mastra agents, tools, and workflows
8. **Development workflows** including common tasks, debugging, and troubleshooting
9. **Specs directory overview** summarizing the 96+ completed features and bug fixes
10. **Authentication and security** documentation for Supabase Auth integration
11. **Updated deployment guide** with environment variables and production considerations

The updated README should serve as a comprehensive onboarding document for new developers and a complete reference for existing team members.

## Relevant Files
Use these files to resolve the chore:

### Files to Read for Context
- **`README.md`** - Current README with basic project overview (needs comprehensive update)
- **`src/lib/db/schema.ts`** - Database schema with all tables, relationships, and indexes (needed for schema documentation)
- **`src/mastra/index.ts`** - Mastra configuration with agents and storage (needed for AI agent documentation)
- **`src/mastra/agents/index.ts`** - Agent definitions (canvasAgent, analysisAgent, imageTextReportAgent)
- **`src/mastra/agents/analysis-agent.ts`** - Analysis agent implementation
- **`src/mastra/agents/image-text-report-agent.ts`** - Image/text report agent
- **`src/mastra/tools/index.ts`** - Mastra tools for AI agents
- **`package.json`** - Dependencies and available scripts (needed for tech stack and scripts documentation)
- **`src/lib/dashboard/apify-transformer.ts`** - Apify data transformation logic (needed for data flow documentation)
- **`src/lib/supabase/server.ts`** - Supabase server-side authentication utilities
- **`src/lib/supabase/client.ts`** - Supabase client-side utilities
- **`middleware.ts`** - Next.js middleware for authentication (needed for auth flow documentation)
- **`src/app/api/*/route.ts`** - All API routes for endpoint documentation
- **`src/components/dashboard/competitor-detail/AdTimeline.tsx`** - Example of complex component (for component architecture)
- **`src/app/dashboard/competitors/[id]/page.tsx`** - Competitor detail page architecture
- **`drizzle.config.ts`** - Database configuration
- **`.env.example`** - Environment variables reference
- **`specs/done/*.md`** - 96 completed spec files documenting features, bugs, and chores

### Files to Modify
- **`README.md`** - Complete rewrite with comprehensive documentation, ASCII diagrams, and detailed explanations

### New Files
None - this is purely a documentation update to the existing README.md file.

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Research Codebase Architecture
- Read all relevant files listed above to understand the complete system architecture
- Analyze the database schema and table relationships from `src/lib/db/schema.ts`
- Study the Mastra agent configuration and tools from `src/mastra/` directory
- Review API routes structure from `src/app/api/` directory
- Examine authentication flows from Supabase integration files
- Review component architecture from key dashboard components
- Survey the specs directory to understand completed features (96 spec files)

### Step 2: Design ASCII Architecture Diagrams
Create ASCII diagrams for:
- **System Architecture** - High-level overview showing Next.js app, Supabase, external APIs, and AI agents
- **Database Schema** - Entity-relationship diagram showing all tables and foreign keys
- **Authentication Flow** - User authentication and session management flow
- **Data Flow** - Ad scraping → transformation → storage → analysis → reporting pipeline
- **Component Hierarchy** - React component tree for dashboard pages
- **API Route Structure** - Endpoint organization and authentication middleware
- **AI Agent Workflow** - Mastra agents, tools, and analysis pipelines

### Step 3: Document Database Architecture
- Create comprehensive table documentation with column descriptions
- Document all foreign key relationships
- Explain the normalized schema design (ad_creatives, ad_variations, ad_region_stats)
- Document indexes and their purposes
- Show the migration from deprecated schema to new normalized schema
- Document user-scoped data isolation with userId foreign keys

### Step 4: Document API Routes and Endpoints
Create detailed documentation for all API routes:
- `/api/competitors` - CRUD operations for competitors
- `/api/ads` - Ad management and retrieval
- `/api/ads/[id]/analysis` - Individual ad analysis endpoint
- `/api/reports` - Report generation and retrieval
- `/api/scrape-google-ads` - Apify integration for scraping
- `/api/analyze-video-ad` - Video ad analysis with Gemini
- `/api/analyze-image-ad` - Image ad analysis
- `/api/analyze-text-ad` - Text ad analysis
- `/api/analyze-landing-page` - Landing page analysis with Firecrawl
- `/api/proxy-image` - CORS proxy for Google Ads images
- `/api/copilotkit` - CopilotKit runtime for AI canvas
- `/api/analysis-tasks` - Background analysis task management

### Step 5: Document AI Agent System
- Explain Mastra framework integration
- Document all three agents: canvasAgent, analysisAgent, imageTextReportAgent
- Document Mastra tools and their purposes
- Explain working memory and state management
- Document the analysis workflow for video, image, and text ads
- Show how agents integrate with CopilotKit
- Document background processing and async task management

### Step 6: Document Component Architecture
- Document the dashboard layout hierarchy
- Explain component organization in `src/components/` directory
- Document state management patterns (Context API, hooks)
- Show the competitor detail page component breakdown
- Document data table patterns with shadcn/ui
- Explain the AI canvas component architecture

### Step 7: Document Authentication and Security
- Document Supabase Auth integration flow
- Explain middleware-based session management
- Document protected routes and API authentication
- Show user-scoped data isolation patterns
- Document login/signup flows and email confirmation
- Explain session refresh and logout functionality

### Step 8: Document External Integrations
Create detailed documentation for:
- **Supabase** - Database, authentication, and storage
- **Apify** - Google Ads scraping API integration
- **OpenAI** - GPT-4o-mini for AI agents and analysis
- **Google Gemini** - Video analysis with multimodal capabilities
- **Firecrawl** - Landing page scraping and analysis
- **YouTube API** - Metadata fetching (optional)
- **CopilotKit** - Real-time AI canvas integration

### Step 9: Document Development Workflows
- Expand the "Available Scripts" section with detailed explanations
- Document database migration workflow
- Add debugging guide with LOG_LEVEL and LOG_FORMAT options
- Document testing workflows for video analysis and scraping
- Add common development tasks (adding features, modifying schemas, etc.)
- Document the repository pattern for database access

### Step 10: Create Specs Directory Overview
- Add a new section documenting the specs/ directory
- Categorize the 96 spec files by type (features, bugs, chores)
- Provide a summary of major features implemented
- Link to key spec files for reference
- Explain the spec format and planning process

### Step 11: Update Getting Started Guide
- Improve the prerequisites section
- Enhance environment variable setup instructions
- Add detailed database setup guide
- Add troubleshooting for common setup issues
- Include first-time contributor guide

### Step 12: Update Deployment Documentation
- Expand Vercel deployment guide
- Document all required environment variables with descriptions
- Add production database setup (Supabase)
- Document serverless considerations and limitations
- Add monitoring and logging in production
- Document the video download system for serverless environments

### Step 13: Add Advanced Topics Section
Create documentation for:
- Custom slash commands in `.claude/commands/`
- Logging infrastructure and correlation IDs
- Error boundaries and client-side error reporting
- Image proxy system for CORS handling
- YouTube metadata repair system
- Ad deduplication logic
- Background task processing

### Step 14: Reorganize and Polish README
- Restructure sections for logical flow
- Add table of contents with anchor links
- Add badges for tech stack and deployment status
- Include code examples where helpful
- Add diagrams and visual aids
- Ensure consistency in formatting and style
- Add emojis sparingly for section headers (as in original)

### Step 15: Validate Documentation Accuracy
- Cross-reference all code examples with actual implementation
- Verify all file paths are correct
- Test all commands listed in the documentation
- Ensure all environment variables are documented
- Verify external links are valid
- Check ASCII diagrams render correctly in markdown

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `cat README.md | wc -l` - Verify README is significantly expanded (should be 800+ lines)
- `grep -c "^#" README.md` - Verify multiple section headers exist (should be 40+ headers)
- `grep -c "\`\`\`" README.md` - Verify code blocks and ASCII diagrams (should be 30+ code blocks)
- `pnpm tsc --noEmit` - Verify no TypeScript errors (documentation shouldn't affect code)
- `pnpm lint` - Verify no linting errors
- `pnpm build` - Verify application builds successfully after documentation changes

## Notes

### ASCII Diagram Style Guide
Use clean ASCII art with box-drawing characters for diagrams. Example:

```
┌─────────────────────────────────────────────────────────────────┐
│                         Dominad Platform                       │
└─────────────────────────────────────────────────────────────────┘
                                  │
                ┌─────────────────┼─────────────────┐
                │                 │                 │
         ┌──────▼──────┐   ┌──────▼──────┐   ┌─────▼──────┐
         │   Next.js   │   │  Supabase   │   │  External  │
         │     App     │   │  Database   │   │    APIs    │
         └─────────────┘   └─────────────┘   └────────────┘
```

### Documentation Principles
- **Comprehensive but scannable** - Use headers, lists, and code blocks for easy navigation
- **Example-driven** - Include real code examples from the codebase
- **Newcomer-friendly** - Assume reader may be new to the project but experienced with web development
- **Reference-quality** - Include enough detail that developers don't need to read source code for common tasks
- **Maintainable** - Use relative paths and avoid hardcoding specific values that change frequently

### Specs Directory Organization
The specs/done/ directory contains 96 completed specifications organized by type:
- **Features** (prefix: `feature-*`) - New functionality added to the application
- **Bug Fixes** (prefix: `bug-*`) - Issues resolved and fixes implemented
- **Chores** (prefix: `chore-*`) - Maintenance, refactoring, and infrastructure improvements
- **Fixes** (prefix: `fix-*`) - Technical corrections and optimizations

Key specs to reference in README:
- `feature-supabase-authentication.md` - Authentication system implementation
- `feature-ai-video-ad-analysis.md` - Video analysis with Gemini
- `refactor-apify-data-flow-normalized-schema.md` - Database schema normalization
- `chore-migrate-libsql-to-supabase.md` - Database migration
- `bug-database-migration-libsql-to-supabase.md` - Migration debugging

### Environment Variables to Document
All environment variables should be listed with:
- Variable name
- Purpose/description
- Required vs optional
- Default value (if any)
- Where to obtain the value (e.g., Supabase dashboard, OpenAI API portal)

Critical variables:
- `DATABASE_URL` - Supabase PostgreSQL connection string (required)
- `SUPABASE_URL` - Supabase project URL (required)
- `SUPABASE_ANON_KEY` - Supabase anonymous key (required)
- `OPENAI_API_KEY` - OpenAI API key for agents (required)
- `GOOGLE_API_KEY` - Google Gemini API key for video analysis (required)
- `APIFY_API_TOKEN` - Apify token for scraping (optional)
- `FIRECRAWL_API_KEY` - Firecrawl API for landing pages (optional)
- `YOUTUBE_API_KEY` - YouTube Data API (optional)

### Architecture Documentation Focus
The architecture documentation should emphasize:
1. **Separation of concerns** - Frontend, backend, database, AI agents are clearly separated
2. **Data flow** - How data moves from scraping → storage → analysis → presentation
3. **Repository pattern** - All database access goes through repositories
4. **Authentication layer** - How Supabase Auth protects routes and isolates user data
5. **Async processing** - Background tasks for long-running AI analysis
6. **Normalized schema** - How the new schema improves data organization vs old schema
7. **Type safety** - TypeScript types inferred from Drizzle ORM schema
