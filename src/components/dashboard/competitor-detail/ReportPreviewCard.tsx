'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Report } from '@/lib/dashboard/types';
import { formatRelativeDate } from '@/lib/dashboard/utils';
import { FileText, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface ReportPreviewCardProps {
  report: Report;
}

export function ReportPreviewCard({ report }: ReportPreviewCardProps) {
  const defaultInsights = [
    'Comprehensive analysis of advertising strategies and market positioning',
    'Key insights into competitive advantages and market opportunities',
    'Detailed recommendations for strategic improvements',
  ];

  // Use real insights from report if available
  const displayInsights = report.insights && report.insights.length > 0
    ? report.insights
    : defaultInsights;

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Competitive Analysis':
        return 'bg-blue-100 text-blue-800';
      case 'Market Research':
        return 'bg-purple-100 text-purple-800';
      case 'Performance':
        return 'bg-green-100 text-green-800';
      case 'Custom':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <Badge className={getTypeColor(report.type)}>
                {report.type}
              </Badge>
            </div>
            <CardTitle className="text-base line-clamp-2">{report.name}</CardTitle>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Generated {formatRelativeDate(report.date)}
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Key Insights:</p>
          <ul className="space-y-1">
            {displayInsights.slice(0, 3).map((insight, index) => (
              <li key={index} className="text-xs text-muted-foreground flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span className="line-clamp-2">{insight}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="ghost" size="sm" className="w-full" asChild>
          <Link href={`/dashboard/reports?id=${report.id}`}>
            View Full Report
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
