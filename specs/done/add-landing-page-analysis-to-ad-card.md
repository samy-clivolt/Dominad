# Chore: Add Landing Page Analysis to AdAnalysisCard

## Chore Description
Add a new "Landing Page Analysis" feature to the `AdAnalysisCard.tsx` component that allows users to analyze the landing page associated with each ad. This will be triggered by clicking a button in the card, similar to how video analysis works. The feature will use the existing `firecrawl-scrape-with-schema.ts` Mastra tool to extract structured marketing data from the landing page URL.

The landing page analysis will extract:
- Value propositions and unique selling points
- Current promotions and offers
- Product/service information
- Social proof elements (testimonials, customer counts, certifications)
- Call-to-action buttons and their purposes
- Contact information

This analysis will be stored in the database alongside the video analysis and displayed in an expandable section within the AdAnalysisCard.

## Relevant Files
Use these files to resolve the chore:

### Existing Files to Modify

**1. `/Users/samy/Documents/GitHub/dominad/src/components/dashboard/ads/AdAnalysisCard.tsx`**
- Main component that displays AI analysis for video ads
- Need to add a "Analyze Landing Page" button that triggers landing page analysis
- Add a new section to display landing page analysis results
- Handle loading and error states for landing page analysis

**2. `/Users/samy/Documents/GitHub/dominad/src/components/dashboard/ads/AdDetailDialog.tsx`**
- Parent component that uses AdAnalysisCard
- Currently manages video analysis state and API calls
- Need to pass landing page URL (clickThroughUrl) and manage landing page analysis state
- Trigger landing page analysis when dialog opens (if URL is available)

**3. `/Users/samy/Documents/GitHub/dominad/src/lib/dashboard/types.ts`**
- Contains TypeScript type definitions
- Need to add a new `LandingPageAnalysisResult` interface based on the firecrawl schema
- Add this to the `AdInsightWithAnalysis` interface to support both video and landing page analysis

**4. `/Users/samy/Documents/GitHub/dominad/src/lib/db/schema.ts`**
- Database schema definition
- The `ad_insights` table already has an `aiAnalysis` JSONB column that can store both video and landing page analysis
- May need to add a new column or extend the existing structure to store landing page analysis separately

**5. `/Users/samy/Documents/GitHub/dominad/src/lib/db/repositories/ad-insights.ts`**
- Repository for ad insights database operations
- Need to add functions to create/retrieve landing page analysis insights
- Similar to existing `createVideoAnalysisInsight` and `getVideoAnalysisByAdId` functions

**6. `/Users/samy/Documents/GitHub/dominad/ai_docs/ai-agents/agents-competitor/tools/firecrawl-scrape-with-schema.ts`**
- Existing Mastra tool for web scraping with structured schema extraction
- Review the current schema and potentially customize it for landing page analysis
- The schema already includes: promotions, valueProposition, products, socialProof, callsToAction, contactInfo
- May need to adjust the schema or system prompt for better ad landing page analysis

**7. `/Users/samy/Documents/GitHub/dominad/src/mastra/tools/index.ts`**
- Central export file for Mastra tools
- Need to ensure firecrawl-scrape-with-schema tool is exported and available

**8. `/Users/samy/Documents/GitHub/dominad/.env.example`**
- Environment variables template
- Need to add `FIRECRAWL_API_KEY` configuration with documentation

### New Files to Create

**1. `/Users/samy/Documents/GitHub/dominad/src/app/api/analyze-landing-page/route.ts`**
- New API route to handle landing page analysis requests
- Similar structure to `/api/analyze-video-ad/route.ts`
- Accept: adId, landingPageUrl, competitorId
- Call the firecrawl-scrape-with-schema Mastra tool
- Store results in ad_insights table with category "landing-page-analysis"
- Return structured landing page analysis data

**2. `/Users/samy/Documents/GitHub/dominad/src/components/dashboard/ads/LandingPageAnalysisCard.tsx`**
- New component to display landing page analysis results
- Similar structure to AdAnalysisCard but tailored for landing page data
- Display: promotions, value proposition, products, social proof, CTAs, contact info
- Use accordion/collapsible sections for better organization

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Update Environment Configuration and Documentation
- Add `FIRECRAWL_API_KEY=` to `.env.example` with clear documentation explaining:
  - What Firecrawl is and why it's needed for landing page analysis
  - How to get an API key from Firecrawl
  - That this is optional - landing page analysis won't work without it

### Step 2: Define TypeScript Types for Landing Page Analysis
- Open `src/lib/dashboard/types.ts`
- Add a new `LandingPageAnalysisResult` interface that matches the firecrawl schema output:
  ```typescript
  export interface LandingPageAnalysisResult {
    promotions?: Array<{
      title: string;
      description: string;
      discount?: string;
      validUntil?: string;
      code?: string;
    }>;
    valueProposition: {
      headline: string;
      subheadline?: string;
      uniqueSellingPoints: string[];
      guarantees?: string[];
    };
    products?: Array<{
      name: string;
      description?: string;
      price?: string;
      category?: string;
      isNew?: boolean;
    }>;
    socialProof?: {
      testimonials?: Array<{
        author: string;
        content: string;
        rating?: number;
      }>;
      customerCount?: string;
      trustedByLogos?: string[];
      certifications?: string[];
    };
    callsToAction: Array<{
      text: string;
      type: 'primary' | 'secondary' | 'trial' | 'demo' | 'contact';
      url?: string;
    }>;
    contactInfo?: {
      email?: string;
      phone?: string;
      address?: string;
      supportHours?: string;
    };
  }
  ```
- Update `AdInsightWithAnalysis` interface to include optional landing page analysis:
  ```typescript
  export interface AdInsightWithAnalysis extends AdInsight {
    aiAnalysis?: VideoAnalysisResult;
    landingPageAnalysis?: LandingPageAnalysisResult;
  }
  ```

### Step 3: Update Database Schema (if needed)
- Review `src/lib/db/schema.ts`
- The existing `aiAnalysis` JSONB column in `ad_insights` table can store both analyses
- Decide whether to:
  - Option A: Use the same `aiAnalysis` column with a discriminator (e.g., `{ type: 'video' | 'landingPage', data: ... }`)
  - Option B: Add a separate `landingPageAnalysis` column for clearer separation
- **Recommended**: Add a new column `landingPageAnalysis` to the `adInsights` table:
  ```typescript
  landingPageAnalysis: text("landing_page_analysis", { mode: "json" })
  ```
- Run `pnpm db:generate` to create migration file
- Run `pnpm db:push` to apply schema changes

### Step 4: Extend Ad Insights Repository
- Open `src/lib/db/repositories/ad-insights.ts`
- Add new functions for landing page analysis:
  ```typescript
  export async function createLandingPageAnalysisInsight(
    adId: string,
    competitorId: string,
    analysis: LandingPageAnalysisResult
  ): Promise<AdInsight>

  export async function getLandingPageAnalysisByAdId(
    adId: string,
    competitorId: string
  ): Promise<AdInsight | null>
  ```
- Follow the same pattern as existing video analysis functions
- Store with category "landing-page-analysis"

### Step 5: Copy and Customize Firecrawl Tool to Mastra Tools Directory
- Copy `ai_docs/ai-agents/agents-competitor/tools/firecrawl-scrape-with-schema.ts` to `src/mastra/tools/firecrawl-landing-page-analysis.ts`
- Customize the schema and system prompt specifically for ad landing page analysis
- Update the default system prompt to focus on extracting marketing elements relevant to advertising competitive analysis
- Ensure the tool ID is updated to `firecrawl-landing-page-analysis`

### Step 6: Export the Firecrawl Tool
- Open `src/mastra/tools/index.ts`
- Import and export the new firecrawl landing page analysis tool:
  ```typescript
  export { firecrawlLandingPageAnalysis } from './firecrawl-landing-page-analysis';
  ```

### Step 7: Create Landing Page Analysis API Route
- Create new file `src/app/api/analyze-landing-page/route.ts`
- Implement POST endpoint:
  - Validate request body with zod schema (adId, landingPageUrl, competitorId)
  - Check if landing page analysis already exists in database
  - If exists, return cached result
  - If not, call firecrawl tool with landingPageUrl
  - Store results in database using repository
  - Return success response with insight data
- Implement GET endpoint:
  - Accept query params: adId, competitorId
  - Retrieve landing page analysis from database
  - Return analysis data or 404 if not found
- Add comprehensive error handling and logging
- Follow the same pattern as `src/app/api/analyze-video-ad/route.ts`

### Step 8: Create Landing Page Analysis Display Component
- Create new file `src/components/dashboard/ads/LandingPageAnalysisCard.tsx`
- Design component to display landing page analysis results:
  - Promotions section with badges for discounts/codes
  - Value proposition section with headline and USPs
  - Products/services grid
  - Social proof elements (testimonials, customer count, certifications)
  - CTAs section with button types
  - Contact information if available
- Use Card, Badge, Accordion, and other shadcn components for consistent styling
- Handle loading and error states
- Make it responsive and compact like AdAnalysisCard

### Step 9: Update AdAnalysisCard Component
- Open `src/components/dashboard/ads/AdAnalysisCard.tsx`
- Add new props to interface:
  ```typescript
  interface AdAnalysisCardProps {
    analysis: VideoAnalysisResult | null;
    loading: boolean;
    error?: string | null;
    landingPageAnalysis?: LandingPageAnalysisResult | null;
    landingPageLoading?: boolean;
    landingPageError?: string | null;
    onAnalyzeLandingPage?: () => void;
    landingPageUrl?: string;
  }
  ```
- Add a new section at the bottom of the card with:
  - "Landing Page Analysis" accordion/collapsible section
  - Button to trigger analysis: "Analyze Landing Page" (only show if URL is available)
  - Display LandingPageAnalysisCard when analysis is available
  - Show loading skeleton when loading
  - Show error message if analysis fails

### Step 10: Update AdDetailDialog to Support Landing Page Analysis
- Open `src/components/dashboard/ads/AdDetailDialog.tsx`
- Add state for landing page analysis:
  ```typescript
  const [landingPageAnalysis, setLandingPageAnalysis] = useState<LandingPageAnalysisResult | null>(null);
  const [landingPageLoading, setLandingPageLoading] = useState(false);
  const [landingPageError, setLandingPageError] = useState<string | null>(null);
  ```
- Create function `analyzeLandingPage` similar to `analyzeVideo`:
  - Check if analysis exists via GET request
  - If not, trigger POST request to analyze
  - Update state with results
- Modify the useEffect to trigger landing page analysis when dialog opens (if clickThroughUrl exists)
- Pass landing page analysis state to AdAnalysisCard component:
  ```typescript
  <AdAnalysisCard
    analysis={analysis}
    loading={analysisLoading}
    error={analysisError}
    landingPageAnalysis={landingPageAnalysis}
    landingPageLoading={landingPageLoading}
    landingPageError={landingPageError}
    onAnalyzeLandingPage={analyzeLandingPage}
    landingPageUrl={ad.clickThroughUrl}
  />
  ```

### Step 11: Testing and Validation
- Test the complete flow:
  1. Open an ad with a clickThroughUrl in AdDetailDialog
  2. Verify landing page analysis is automatically triggered
  3. Verify loading state is displayed correctly
  4. Verify analysis results are displayed in LandingPageAnalysisCard
  5. Test error handling when Firecrawl API fails
  6. Test caching - opening the same ad should use cached results
  7. Verify manual trigger button works correctly
- Test with ads that have no clickThroughUrl (should gracefully hide the feature)
- Test with different landing page structures to ensure robust extraction

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type check all TypeScript files with zero errors
- `pnpm lint` - Run ESLint to ensure code quality standards are met
- `pnpm db:generate` - Verify database schema changes generate migrations correctly
- `pnpm db:push` - Verify database migrations apply successfully
- `pnpm build` - Build the entire application to ensure no build errors

## Notes
- The Firecrawl API requires an API key (`FIRECRAWL_API_KEY` in environment variables)
- Firecrawl has rate limits and costs - consider caching analysis results aggressively
- The firecrawl tool schema is already well-designed for e-commerce/marketing pages
- Consider adding a "Re-analyze" button in case the landing page content changes
- Landing page analysis should work for any URL, not just specific platforms
- The analysis will be most useful for ads with clear landing pages (not homepage URLs)
- Consider showing a warning or different UI for homepage URLs vs. dedicated landing pages
- The current firecrawl schema focuses on e-commerce/SaaS - may need adjustment for other industries
- Error handling should clearly distinguish between:
  - Missing API key (user needs to configure)
  - Invalid URL (bad data)
  - Firecrawl API errors (service issues)
  - Scraping failures (page structure issues)
