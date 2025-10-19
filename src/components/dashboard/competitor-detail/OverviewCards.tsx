'use client';

import { MetricCard } from './MetricCard';
import { formatRelativeDate } from '@/lib/dashboard/utils';
import { TrendingUp, Clock, FileText, Activity } from 'lucide-react';
import type { Ad, AnalysisTask, Report } from '@/lib/dashboard/types';

interface OverviewCardsProps {
  ads: Ad[];
  tasks: AnalysisTask[];
  reports: Report[];
  lastScrapeDate: string | null;
}

export function OverviewCards({
  ads,
  tasks,
  reports,
  lastScrapeDate
}: OverviewCardsProps) {

  // Calculate metrics
  const totalAds = ads.filter((ad) => ad.status === 'Active').length;

  // Get latest task status
  const latestTask = tasks.sort((a, b) =>
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  )[0];

  const analysisStatus = latestTask ? latestTask.status : 'No tasks';

  // Get analysis status color
  const getAnalysisStatusDisplay = () => {
    if (!latestTask) return 'No Analysis';

    switch (latestTask.status) {
      case 'running':
        return 'Running';
      case 'completed':
        return 'Up to date';
      case 'failed':
        return 'Failed';
      case 'pending':
        return 'Pending';
      default:
        return analysisStatus;
    }
  };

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

      <MetricCard
        title="Analysis Status"
        value={getAnalysisStatusDisplay()}
        icon={Activity}
        description={latestTask ? `Task: ${latestTask.type}` : 'Start a new analysis'}
      />
    </div>
  );
}
