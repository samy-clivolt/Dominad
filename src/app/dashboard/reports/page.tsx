'use client';

import { useEffect, useState } from 'react';
import { ReportsTable } from '@/components/dashboard/ReportsTable';
import type { Report } from '@/lib/dashboard/types';
import { Skeleton } from '@/components/ui/skeleton';
import { logger } from '@/lib/logger';

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/reports');
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to fetch reports');
        }

        setReports(data.reports);
        logger.info('[ReportsPage] Fetched reports successfully', {
          count: data.reports.length,
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch reports';
        setError(errorMessage);
        logger.error('[ReportsPage] Error fetching reports', {
          error: err,
          errorMessage,
        });
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Reports</h2>
          <p className="text-muted-foreground mt-2">
            Access competitive analysis and market research reports
          </p>
        </div>

        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Reports</h2>
          <p className="text-muted-foreground mt-2">
            Access competitive analysis and market research reports
          </p>
        </div>

        <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Reports</h2>
        <p className="text-muted-foreground mt-2">
          Access competitive analysis and market research reports
        </p>
      </div>

      <ReportsTable data={reports} />
    </div>
  );
}
