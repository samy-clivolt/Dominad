'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { Competitor, AnalysisTask } from '@/lib/dashboard/types';
import { getStatusColor } from '@/lib/dashboard/utils';
import { ExternalLink, Copy, Edit, Globe, Tag, Languages, MapPin, Eye, Activity } from 'lucide-react';
import { useState } from 'react';
import { useCompetitors } from '@/hooks/useCompetitors';
import { logger } from '@/lib/logger';
import { AdAnalysisPanel } from './AdAnalysisPanel';
import { LatestReports } from './LatestReports';

interface CompetitorHeaderProps {
  competitor: Competitor;
  onEdit?: () => void;
  onScrape?: () => void;
  tasks: AnalysisTask[];
  onTasksUpdate?: (tasks: AnalysisTask[]) => void;
}

export function CompetitorHeader({ competitor, onEdit, onScrape, tasks, onTasksUpdate }: CompetitorHeaderProps) {
  const [copied, setCopied] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { correlationId } = useCompetitors();

  const copyAdvertiserId = () => {
    logger.debug('Copied advertiser ID to clipboard', {
      correlationId,
      competitorId: competitor.id,
      competitorName: competitor.name,
    });

    navigator.clipboard.writeText(competitor.googleAdvertiserId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{competitor.name}</h1>
            <Badge className={getStatusColor(competitor.status)}>
              {competitor.status}
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <Globe className="h-4 w-4" />
            <a
              href={competitor.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm hover:text-primary hover:underline flex items-center gap-1"
            >
              {competitor.website}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit} disabled={!onEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
          <Button size="sm" onClick={onScrape} disabled={!onScrape}>
            <Eye className="h-4 w-4 mr-2" />
            Spy
          </Button>
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                <Activity className="h-4 w-4 mr-2" />
                Analysis
              </Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-[600px] overflow-y-auto p-6">
              <SheetHeader className="mb-6">
                <SheetTitle>Ad Analysis</SheetTitle>
                <SheetDescription>
                  Monitor and trigger ad analysis tasks
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-8">
                <div className="pb-6 border-b">
                  <AdAnalysisPanel
                    competitor={competitor}
                    tasks={tasks}
                    onTasksUpdate={onTasksUpdate}
                  />
                </div>

                <div>
                  <LatestReports
                    competitorId={competitor.id}
                    competitorName={competitor.name}
                  />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Copy className="h-3 w-3" />
            Google Advertiser ID
          </p>
          <div className="flex items-center gap-2">
            <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
              {competitor.googleAdvertiserId}
            </code>
            <Button
              variant="ghost"
              size="sm"
              onClick={copyAdvertiserId}
              className="h-7 w-7 p-0"
              aria-label="Copy Advertiser ID"
            >
              <Copy className="h-3 w-3" />
            </Button>
            {copied && (
              <span className="text-xs text-green-600">Copied!</span>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Tag className="h-3 w-3" />
            Industry & Niche
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{competitor.industry}</Badge>
            <Badge variant="outline">{competitor.niche}</Badge>
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <MapPin className="h-3 w-3" />
            Target Countries
          </p>
          <div className="flex flex-wrap gap-1">
            {competitor.targetCountries.map((country) => (
              <Badge key={country} variant="outline" className="text-xs">
                {country}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Languages className="h-3 w-3" />
            Target Languages
          </p>
          <div className="flex flex-wrap gap-1">
            {competitor.targetLanguages.map((lang) => (
              <Badge key={lang} variant="outline" className="text-xs">
                {lang.toUpperCase()}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <Separator />
    </div>
  );
}
