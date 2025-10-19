'use client';

import { notFound } from 'next/navigation';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  getAdsByCompetitorId,
  getTasksByCompetitorId,
  getInsightsByCompetitorId,
} from '@/lib/dashboard/data';
import { CompetitorHeader } from '@/components/dashboard/competitor-detail/CompetitorHeader';
import { OverviewCards } from '@/components/dashboard/competitor-detail/OverviewCards';
import { AdTimeline } from '@/components/dashboard/competitor-detail/AdTimeline';
import { InsightsDashboard } from '@/components/dashboard/competitor-detail/InsightsDashboard';
import { GoogleAdsScrapeDialog } from '@/components/dashboard/competitor-detail/GoogleAdsScrapeDialog';
import { CompetitorFormDialog } from '@/components/dashboard/CompetitorFormDialog';
import { toast } from 'sonner';
import { useCompetitors } from '@/hooks/useCompetitors';
import { logger } from '@/lib/logger';
import type { Ad, Competitor, AnalysisTask, AdInsight, Report } from '@/lib/dashboard/types';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function CompetitorDetailPage({ params }: PageProps) {
  const [id, setId] = useState<string>('');
  const { getCompetitorById, updateCompetitor, correlationId, loading } = useCompetitors();
  const [scrapedAds, setScrapedAds] = useState<Ad[]>([]);
  const [scrapeDialogOpen, setScrapeDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [staticAds, setStaticAds] = useState<Ad[]>([]);
  const [allAds, setAllAds] = useState<Ad[]>([]);
  const [tasks, setTasks] = useState<AnalysisTask[]>([]);
  const [insights, setInsights] = useState<AdInsight[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [lastScrapeDate, setLastScrapeDate] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize data
  useEffect(() => {
    params.then(async ({ id: competitorId }) => {
      setId(competitorId);

      // Fetch ads, tasks, and insights asynchronously
      getAdsByCompetitorId(competitorId).then(setStaticAds);
      getTasksByCompetitorId(competitorId).then(setTasks);
      getInsightsByCompetitorId(competitorId).then(setInsights);

      // Fetch reports from API
      try {
        const params = new URLSearchParams({
          competitorId,
          limit: '10',
          orderBy: 'date',
          orderDirection: 'desc',
        });
        const response = await fetch(`/api/reports?${params.toString()}`);
        const data = await response.json();
        if (data.success) {
          setReports(data.reports);
        }
      } catch (error) {
        logger.error('Failed to fetch reports', { error, errorMessage: error instanceof Error ? error.message : 'Unknown error' });
      }

      logger.info('Competitor detail page mounted', {
        correlationId,
        competitorId,
      });
    });
  }, [params, correlationId]);

  // Fetch initial data when id is available
  const competitor = id ? getCompetitorById(id) : undefined;

  // Log when competitor data is fetched or loading
  useEffect(() => {
    if (loading) {
      logger.debug('Competitor data loading', {
        correlationId,
        competitorId: id,
      });
    } else if (competitor) {
      logger.debug('Competitor data fetched for detail page', {
        correlationId,
        competitorId: competitor.id,
        competitorName: competitor.name,
      });
    } else if (id) {
      logger.warn('Competitor not found in detail page', {
        correlationId,
        competitorId: id,
      });
    }
  }, [competitor, id, correlationId, loading]);

  // Update allAds when staticAds or scrapedAds change
  // Deduplicate ads by ID, preferring staticAds (database) over scrapedAds
  useEffect(() => {
    const adsMap = new Map<string, Ad>();

    // Add scraped ads first
    scrapedAds.forEach((ad) => {
      adsMap.set(ad.id, ad);
    });

    // Add static ads (database), overwriting any duplicates
    staticAds.forEach((ad) => {
      adsMap.set(ad.id, ad);
    });

    setAllAds(Array.from(adsMap.values()));
  }, [scrapedAds, staticAds]);

  // Compute last scrape date from ads
  useEffect(() => {
    if (staticAds.length === 0) {
      setLastScrapeDate(null);
      return;
    }

    // Find the most recent detectedDate from all ads
    const dates = staticAds
      .map((ad) => ad.detectedDate)
      .filter((date): date is string => date !== undefined && date !== null)
      .map((date) => new Date(date).getTime())
      .filter((time) => !isNaN(time));

    if (dates.length === 0) {
      setLastScrapeDate(null);
      return;
    }

    const mostRecentTime = Math.max(...dates);
    const mostRecentDate = new Date(mostRecentTime).toISOString();
    setLastScrapeDate(mostRecentDate);
  }, [staticAds]);

  // Handle tasks update from AdAnalysisPanel
  const handleTasksUpdate = useCallback((updatedTasks: AnalysisTask[]) => {
    setTasks(updatedTasks);
  }, []);

  // Poll for task updates when there are active tasks
  useEffect(() => {
    if (!id) return;

    const activeTasks = tasks.filter(
      (task) => task.status === 'running' || task.status === 'pending'
    );

    if (activeTasks.length > 0) {
      logger.info('[CompetitorDetailPage] Starting page-level polling for active tasks', {
        taskCount: activeTasks.length,
        competitorId: id,
      });

      // Clear any existing interval
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }

      // Poll every 5 seconds
      pollingIntervalRef.current = setInterval(async () => {
        logger.debug('[CompetitorDetailPage] Polling for task updates');

        try {
          const refreshedTasks = await getTasksByCompetitorId(id);
          setTasks(refreshedTasks);
        } catch (error) {
          logger.error('[CompetitorDetailPage] Error polling tasks', {
            error,
            errorMessage: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }, 5000); // Poll every 5 seconds
    } else {
      // No active tasks, clear polling
      if (pollingIntervalRef.current) {
        logger.info('[CompetitorDetailPage] No active tasks, stopping page-level polling');
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }

    // Cleanup on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [id, tasks]);

  // Handle 404 if competitor not found (only after loading completes)
  if (!loading && id && !competitor) {
    logger.warn('Competitor not found - returning 404', {
      correlationId,
      competitorId: id,
    });
    notFound();
  }

  // Show loading state while fetching data
  if (loading || !id || !competitor) {
    return (
      <div className="space-y-6 p-6">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded" />
          ))}
        </div>
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  /**
   * Handles completion of Google Ads scraping
   */
  const handleScrapeComplete = async (ads: Ad[]) => {
    const adsCount = ads.length;
    toast.success(`Successfully scraped ${adsCount} ads!`);

    // Refresh ads from database (last scrape date will be automatically updated via useEffect)
    if (id) {
      const refreshedAds = await getAdsByCompetitorId(id);
      setStaticAds(refreshedAds);
      // Clear scraped ads since they're now in staticAds from database
      setScrapedAds([]);
    }
  };

  /**
   * Handle opening the edit dialog
   */
  const handleEditCompetitor = () => {
    logger.info('Edit competitor clicked from detail page', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitor.name,
    });

    setEditDialogOpen(true);
  };

  /**
   * Handle submitting competitor edit
   */
  const handleSubmitCompetitor = (competitorData: Omit<Competitor, 'id'>) => {
    logger.info('Updating competitor from detail page', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitorData.name,
    });

    updateCompetitor(competitor.id, competitorData);

    toast.success('Competitor Updated', {
      description: `${competitorData.name} has been updated successfully.`,
    });
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header Section */}
      <CompetitorHeader
        competitor={competitor}
        onEdit={handleEditCompetitor}
        onScrape={() => setScrapeDialogOpen(true)}
        tasks={tasks}
        onTasksUpdate={handleTasksUpdate}
      />

      {/* Overview Cards */}
      <OverviewCards
        ads={allAds}
        tasks={tasks}
        reports={reports}
        lastScrapeDate={lastScrapeDate}
      />

      {/* Ad Timeline - Full Width */}
      <AdTimeline ads={allAds} />

      {/* Full-width section below */}
      <InsightsDashboard insights={insights} />

      {/* Google Ads Scrape Dialog */}
      <GoogleAdsScrapeDialog
        competitor={competitor}
        open={scrapeDialogOpen}
        onOpenChange={setScrapeDialogOpen}
        onScrapeComplete={handleScrapeComplete}
      />

      {/* Competitor Edit Dialog */}
      <CompetitorFormDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSubmit={handleSubmitCompetitor}
        competitor={competitor}
        mode="edit"
      />
    </div>
  );
}
