'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Report } from '@/lib/dashboard/types';
import { FileText, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { logger } from '@/lib/logger';

interface LatestReportsProps {
  competitorId: string;
  competitorName: string;
}

export function LatestReports({ competitorId, competitorName }: LatestReportsProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchReports() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          competitorId,
          limit: '4',
          orderBy: 'date',
          orderDirection: 'desc',
        });

        const response = await fetch(`/api/reports?${params.toString()}`);
        const data = await response.json();

        if (data.success) {
          setReports(data.reports);
          logger.info('[LatestReports] Fetched reports', {
            competitorId,
            count: data.reports.length,
          });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.error('[LatestReports] Error fetching reports', {
          error,
          errorMessage,
        });
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, [competitorId]);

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
}
