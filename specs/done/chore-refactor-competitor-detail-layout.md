# Chore: Refactor Competitor Detail Page Layout & Components

## Chore Description
Refactor the competitor detail page layout to improve vertical space utilization and UI organization:

1. **Simplify AdTimeline Filters** - Remove verbose filters (activity length, impressions range, regions, views) and replace with simpler ad type and keywords filters
2. **Transform Analysis Status Card** - Make the 4th overview metric card (Analysis Status) clickable to open a Sheet panel with analysis tools
3. **Reorganize Layout** - Give AdTimeline 3/4 width (up from 2/3), move AdAnalysisPanel to Sheet, simplify LatestReports display
4. **Optimize Components** - Remove Card wrappers from AdAnalysisPanel and LatestReports for Sheet display

**Benefits:**
- AdTimeline gets 50% more horizontal space (2/3 → 3/4 width)
- Reduced filter complexity improves usability
- Analysis features accessible via intuitive clickable card
- Sheet panel prevents vertical overflow with max-height constraints
- All functionality preserved, better organized

## Relevant Files
Use these files to resolve the chore:

### Files to Modify

1. **`src/components/dashboard/competitor-detail/AdTimeline.tsx`**
   - Current complex filter system with 3 rows of filters
   - Need to remove: activity length, impressions range, regions multi-select, views range filters
   - Need to add: ad type filter, keywords multi-select (top 20 by frequency)
   - Update filter logic, state management, and UI layout

2. **`src/components/dashboard/competitor-detail/OverviewCards.tsx`**
   - Currently displays 4 static MetricCard components
   - Need to add Sheet component integration
   - Make Analysis Status card (4th card) clickable
   - Add state management for Sheet open/close
   - Include AdAnalysisPanel and LatestReports in Sheet content
   - Add new props: `competitor`, `onTasksUpdate`

3. **`src/components/dashboard/competitor-detail/MetricCard.tsx`**
   - Currently a simple presentational component
   - Need to add optional `onClick` prop to support clickable behavior
   - Add hover effects for interactive cards

4. **`src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`**
   - Currently wrapped in Card component (lines 378-572)
   - Need to remove outer Card wrapper
   - Convert CardHeader/CardTitle/CardDescription to div elements
   - Add max-height constraint to Accordion container
   - Keep all internal logic (polling, Dialog, state) unchanged

5. **`src/components/dashboard/competitor-detail/LatestReports.tsx`**
   - Currently displays up to 4 reports using ReportPreviewCard
   - Need to remove outer Card wrapper
   - Simplify to show only the most recent report (reports[0])
   - Create compact layout with FileText icon, name, date, arrow link button
   - Update "View All Reports" button to show count
   - Simplify loading skeleton from 3 items to 1 item

6. **`src/app/dashboard/competitors/[id]/page.tsx`**
   - Current layout: 2-column grid (2/3 left, 1/3 right)
   - Left: AdTimeline + InsightsDashboard
   - Right: AdAnalysisPanel + LatestReports
   - Need to update to: 4-column grid (3/4 left, 1/4 right)
   - Left: AdTimeline only
   - Right: LatestReports only
   - Bottom: InsightsDashboard (full width)
   - Remove AdAnalysisPanel from layout (now in Sheet)
   - Update OverviewCards props to include competitor and onTasksUpdate

### Existing Components (No Changes)
- **`src/components/ui/sheet.tsx`** - Already exists with all necessary exports (Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger)
- **`src/components/ui/multi-select.tsx`** - Already exists, will be used for keywords filter
- **`src/lib/dashboard/types.ts`** - Type definitions (Competitor, AnalysisTask, Report, Ad)
- **`src/lib/dashboard/utils.ts`** - Utility functions like formatRelativeDate

## Step by Step Tasks
IMPORTANT: Execute every step in order, top to bottom.

### Step 1: Simplify AdTimeline Filters
**File:** `src/components/dashboard/competitor-detail/AdTimeline.tsx`

- Remove old filter state variables (lines 108-111):
  - `activityLengthFilter`
  - `impressionsFilter`
  - `regionsFilter`
  - `viewsFilter`
- Add new state variables:
  ```typescript
  const [adTypeFilter, setAdTypeFilter] = useState<string>('all');
  const [keywordsFilter, setKeywordsFilter] = useState<string[]>([]);
  ```
- Create `getUniqueKeywords()` utility function:
  ```typescript
  function getUniqueKeywords(ads: Ad[]): MultiSelectOption[] {
    const keywordFrequency = new Map<string, number>();

    // Count keyword frequency
    ads.forEach((ad) => {
      if (ad.targetKeywords && Array.isArray(ad.targetKeywords)) {
        ad.targetKeywords.forEach((keyword) => {
          const count = keywordFrequency.get(keyword) || 0;
          keywordFrequency.set(keyword, count + 1);
        });
      }
    });

    // Sort by frequency, take top 20, then sort alphabetically
    return Array.from(keywordFrequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([keyword]) => ({
        value: keyword,
        label: keyword,
      }));
  }
  ```
- Remove helper functions (lines 81-104):
  - `matchesActivityLengthFilter()`
  - `matchesRangeFilter()`
- Remove old utility functions:
  - `getActivityLengthInDays()` (lines 30-36)
  - `getTotalImpressions()` (lines 38-54)
  - `getUniqueRegions()` (lines 56-75)
  - `hasYouTubeViews()` (lines 77-79)
- Update `filteredAds` useMemo logic (lines 120-169):
  - Keep search filter as is
  - Remove activity length filter
  - Remove impressions range filter
  - Remove region filter
  - Remove views range filter
  - Add ad type filter logic:
    ```typescript
    // Ad type filter
    if (adTypeFilter !== 'all') {
      filtered = filtered.filter((ad) => ad.adType === adTypeFilter);
    }
    ```
  - Add keywords filter logic:
    ```typescript
    // Keywords filter
    if (keywordsFilter.length > 0) {
      filtered = filtered.filter((ad) => {
        if (!ad.targetKeywords || ad.targetKeywords.length === 0) return false;
        return ad.targetKeywords.some((keyword) => keywordsFilter.includes(keyword));
      });
    }
    ```
- Memoize keyword options:
  ```typescript
  const keywordOptions = useMemo(() => getUniqueKeywords(ads), [ads]);
  ```
- Update filter UI (lines 226-336) to 2 rows:
  ```tsx
  <div className="space-y-3">
    {/* Row 1: Search (full width) */}
    <Input
      placeholder="Search ads by title or description..."
      value={searchQuery}
      onChange={(e) => {
        setSearchQuery(e.target.value);
        handleFilterChange();
      }}
    />

    {/* Row 2: Ad Type + Keywords (2 columns) */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <Select
        value={adTypeFilter}
        onValueChange={(value) => {
          setAdTypeFilter(value);
          handleFilterChange();
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Ad Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Types</SelectItem>
          <SelectItem value="Text">Text</SelectItem>
          <SelectItem value="Image">Image</SelectItem>
          <SelectItem value="Video">Video</SelectItem>
        </SelectContent>
      </Select>

      <MultiSelect
        options={keywordOptions}
        selected={keywordsFilter}
        onChange={(selected) => {
          setKeywordsFilter(selected);
          handleFilterChange();
        }}
        placeholder="All Keywords"
        emptyText="No keywords found"
      />
    </div>
  </div>
  ```
- Update `resetFilters()` function (lines 183-190):
  ```typescript
  const resetFilters = () => {
    setSearchQuery('');
    setAdTypeFilter('all');
    setKeywordsFilter([]);
    setCurrentPage(1);
  };
  ```
- Update `hasActiveFilters` (lines 192-199):
  ```typescript
  const hasActiveFilters =
    searchQuery ||
    adTypeFilter !== 'all' ||
    keywordsFilter.length > 0;
  ```
- Update empty state message (line 344):
  ```tsx
  <p className="text-xs text-muted-foreground">
    Try adjusting your ad type, keywords, or search filters
  </p>
  ```

### Step 2: Add onClick Support to MetricCard
**File:** `src/components/dashboard/competitor-detail/MetricCard.tsx`

- Add optional `onClick` prop to interface (line 7-16):
  ```typescript
  interface MetricCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: {
      direction: TrendDirection;
      percentage: number;
    };
    description?: string;
    onClick?: () => void; // NEW
  }
  ```
- Update component signature and Card wrapper (lines 18, 46):
  ```typescript
  export function MetricCard({ title, value, icon: Icon, trend, description, onClick }: MetricCardProps) {
    // ...
    return (
      <Card
        className={cn(
          "hover:shadow-md transition-shadow",
          onClick && "cursor-pointer hover:bg-accent/50 transition-colors"
        )}
        onClick={onClick}
      >
        {/* ... rest of component ... */}
      </Card>
    );
  }
  ```
- Add import for cn utility:
  ```typescript
  import { cn } from '@/lib/utils';
  ```

### Step 3: Transform OverviewCards with Sheet Integration
**File:** `src/components/dashboard/competitor-detail/OverviewCards.tsx`

- Update imports:
  ```typescript
  'use client';

  import { useState } from 'react';
  import { MetricCard } from './MetricCard';
  import { formatRelativeDate } from '@/lib/dashboard/utils';
  import { TrendingUp, Clock, FileText, Activity } from 'lucide-react';
  import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger
  } from '@/components/ui/sheet';
  import { AdAnalysisPanel } from './AdAnalysisPanel';
  import { LatestReports } from './LatestReports';
  import type { Ad, AnalysisTask, Report, Competitor } from '@/lib/dashboard/types';
  ```
- Update interface (lines 8-13):
  ```typescript
  interface OverviewCardsProps {
    ads: Ad[];
    tasks: AnalysisTask[];
    reports: Report[];
    lastScrapeDate: string | null;
    competitor: Competitor;           // NEW
    onTasksUpdate?: (tasks: AnalysisTask[]) => void;  // NEW
  }
  ```
- Update component signature and add Sheet state (line 15):
  ```typescript
  export function OverviewCards({
    ads,
    tasks,
    reports,
    lastScrapeDate,
    competitor,
    onTasksUpdate
  }: OverviewCardsProps) {
    const [sheetOpen, setSheetOpen] = useState(false);

    // ... existing logic ...
  }
  ```
- Wrap 4th MetricCard with Sheet (lines 45-77):
  ```tsx
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <MetricCard
        title="Total Ads Detected"
        value={totalAds}
        icon={TrendingUp}
        description={`${ads.length} total (including inactive)`}
      />

      <MetricCard
        title="Last Scan"
        value={lastScrapeDate ? formatRelativeDate(lastScrapeDate) : 'Never'}
        icon={Clock}
        description={lastScrapeDate ? `Last ads scrape` : 'No scans yet'}
      />

      <MetricCard
        title="Reports Generated"
        value={reports.length}
        icon={FileText}
        description="Available reports"
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <div>
            <MetricCard
              title="Analysis Status"
              value={getAnalysisStatusDisplay()}
              icon={Activity}
              description={latestTask ? `Task: ${latestTask.type}` : 'Start a new analysis'}
              onClick={() => setSheetOpen(true)}
            />
          </div>
        </SheetTrigger>
        <SheetContent className="w-full sm:max-w-[600px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Ad Analysis</SheetTitle>
            <SheetDescription>
              Monitor and trigger ad analysis tasks
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 py-6">
            <AdAnalysisPanel
              competitor={competitor}
              tasks={tasks}
              onTasksUpdate={onTasksUpdate}
            />

            <LatestReports
              competitorId={competitor.id}
              competitorName={competitor.name}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
  ```

### Step 4: Modify AdAnalysisPanel for Sheet Display
**File:** `src/components/dashboard/competitor-detail/AdAnalysisPanel.tsx`

- Remove outer Card wrapper (line 378):
  - Replace `<Card>` with `<div className="space-y-4">`
- Replace CardHeader with div (lines 379-478):
  ```tsx
  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Control Panel</h3>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Sparkles className="h-4 w-4 mr-2" />
                New Analysis
              </Button>
            </DialogTrigger>
            {/* ... existing DialogContent ... */}
          </Dialog>
        </div>
        <p className="text-sm text-muted-foreground">
          Monitor and trigger ad analysis tasks
        </p>
      </div>
  ```
- Replace CardContent with div and add max-height to Accordion (lines 480-571):
  ```tsx
      {/* Accordion Section */}
      <div className="max-h-[400px] overflow-y-auto">
        <Accordion type="single" collapsible defaultValue="active-tasks" className="w-full">
          {/* ... existing accordion items ... */}
        </Accordion>
      </div>
    </div>
  );
  ```
- Remove closing Card tag (line 572)
- Keep all internal logic unchanged (Dialog, Accordion, polling, state management)

### Step 5: Simplify LatestReports Display
**File:** `src/components/dashboard/competitor-detail/LatestReports.tsx`

- Add new imports:
  ```typescript
  import { FileText, ArrowRight } from 'lucide-react';
  ```
- Remove outer Card wrapper completely
- Replace entire component return statement (lines 61-134):
  ```tsx
  // Helper function for relative date formatting
  const formatRelativeDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return `${Math.floor(diffInDays / 30)} months ago`;
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Latest Report</h3>
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Latest Report</h3>

      {reports.length === 0 ? (
        <div className="text-sm text-muted-foreground py-4 text-center">
          <p>No reports yet</p>
          <Button variant="outline" size="sm" disabled className="mt-2">
            View All Reports
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Most Recent Report */}
          <div className="flex items-center justify-between gap-2 p-3 rounded-lg border bg-card">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{reports[0].name}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{formatRelativeDate(reports[0].date)}</span>
                  {reports[0].adIds && reports[0].adIds.length > 0 && (
                    <>
                      <span>•</span>
                      <span>{reports[0].adIds.length} ads</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" asChild>
              <Link href={`/dashboard/reports/${reports[0].id}`}>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* View All Button */}
          <Button variant="outline" size="sm" className="w-full" asChild>
            <Link href={`/dashboard/reports?competitor=${encodeURIComponent(competitorName)}`}>
              View All Reports
              {reports.length > 1 && ` (${reports.length})`}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
  ```
- Remove all Card-related imports (Card, CardContent, CardDescription, CardHeader, CardTitle) from line 5
- Remove Badge import (no longer needed)
- Remove ReportPreviewCard import (line 9)
- Remove FileQuestion import (replaced with FileText)

### Step 6: Update Page Layout
**File:** `src/app/dashboard/competitors/[id]/page.tsx`

- Update OverviewCards props (line 279):
  ```tsx
  <OverviewCards
    ads={allAds}
    tasks={tasks}
    reports={reports}
    lastScrapeDate={lastScrapeDate}
    competitor={competitor}
    onTasksUpdate={handleTasksUpdate}
  />
  ```
- Update grid layout (lines 282-294):
  ```tsx
  {/* Main Content Grid */}
  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
    {/* Left Column - AdTimeline (3/4 width on large screens) */}
    <div className="lg:col-span-3 space-y-6">
      <AdTimeline ads={allAds} />
    </div>

    {/* Right Column - LatestReports only (1/4 width on large screens) */}
    <div className="lg:col-span-1 space-y-6">
      <LatestReports competitorId={competitor.id} competitorName={competitor.name} />
    </div>
  </div>

  {/* Full-width section below */}
  <InsightsDashboard insights={insights} />
  ```
- Remove AdAnalysisPanel import from line 12 (no longer used in page layout)

### Step 7: Run Validation Commands
Execute validation commands to ensure zero regressions.

## Validation Commands
Execute every command to validate the chore is complete with zero regressions.

- `pnpm tsc --noEmit` - Type check the entire codebase to ensure no TypeScript errors
- `pnpm build` - Build the application to ensure all components compile correctly
- `pnpm dev` - Start the development server and manually test:
  - Navigate to `/dashboard/competitors/[id]` page
  - Verify AdTimeline filters show only search, ad type, and keywords (2 rows)
  - Test ad type filter (All Types, Text, Image, Video)
  - Test keywords multi-select with top 20 keywords
  - Verify reset filters button clears all filters
  - Click Analysis Status card and verify Sheet opens from right
  - Verify Sheet displays AdAnalysisPanel and LatestReports
  - Test "New Analysis" Dialog opens from Sheet
  - Verify LatestReports shows only most recent report with arrow link
  - Click arrow link and verify navigation to report detail page
  - Verify "View All Reports" button shows count if > 1 report
  - Verify AdTimeline uses 3/4 width and LatestReports uses 1/4 width
  - Verify InsightsDashboard displays full-width below grid
  - Test responsive layout on mobile (Sheet should be full-width)
  - Verify task polling still works (tasks update in Sheet)
  - Verify all existing functionality preserved

## Notes
- The Sheet component already exists in the codebase at `src/components/ui/sheet.tsx` with all necessary exports
- The default Sheet width is `sm:max-w-sm` but we're overriding it to `sm:max-w-[600px]` for more space
- The AdTimeline will benefit from 50% more horizontal space (2/3 → 3/4 grid columns)
- Keywords filter extracts from `ad.targetKeywords[]` array property on Ad type
- The new layout prioritizes vertical space by reducing filter complexity from 3 rows to 2 rows
- AdAnalysisPanel polling mechanism will continue to work inside Sheet (no changes to logic)
- LatestReports fetches 4 reports but only displays the first one, keeping cache warm for Sheet display
- The formatRelativeDate utility exists in `@/lib/dashboard/utils` and should be imported
- All Card, CardHeader, CardTitle, CardDescription, CardContent components can be removed from LatestReports and AdAnalysisPanel imports since they're no longer wrapped in Card components
- The Sheet will overlay the page content and be accessible by clicking the Analysis Status metric card
- Mobile responsiveness is handled automatically by Sheet component with `w-full` class (full-width on mobile)
