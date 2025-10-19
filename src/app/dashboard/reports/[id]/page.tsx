'use client';

import { notFound } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { AdDetailDialog } from '@/components/dashboard/ads/AdDetailDialog';
import { ResultsRenderer } from '@/components/dashboard/reports/ResultsRenderer';
import { FileText, Calendar, Target, Package, Info, ArrowLeft, Eye, Play, Clock, BarChart3 } from 'lucide-react';
import { logger } from '@/lib/logger';
import { extractYouTubeVideoId, fetchYouTubeVideoMetadata, YouTubeVideoMetadata } from '@/lib/dashboard/youtube-utils';
import type { Report, Ad, ReportMetadata } from '@/lib/dashboard/types';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// Component for Ad Preview with YouTube metadata support
function AdPreviewCard({ ad, onClick }: { ad: Ad; onClick: () => void }) {
  const [imageError, setImageError] = useState(false);
  const [youtubeMetadata, setYoutubeMetadata] = useState<YouTubeVideoMetadata | null>(null);
  const isVideoAd = ad.adType === 'video';

  useEffect(() => {
    const fetchMetadata = async () => {
      if (!ad.videoUrl || !isVideoAd) return;

      const videoId = extractYouTubeVideoId(ad.videoUrl);
      if (!videoId) return;

      try {
        const metadata = await fetchYouTubeVideoMetadata(videoId);
        setYoutubeMetadata(metadata);
      } catch (error) {
        logger.error('Error fetching YouTube metadata', {
          adId: ad.id,
          error,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    };

    fetchMetadata();
  }, [ad.videoUrl, ad.id, isVideoAd]);

  const thumbnailUrl = youtubeMetadata?.thumbnailUrl || ad.previewUrl;

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Ad Preview */}
          {thumbnailUrl && !imageError ? (
            <div className="aspect-video relative rounded-md overflow-hidden bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailUrl}
                alt={ad.title || 'Ad preview'}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
              {isVideoAd && (
                <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-full p-2">
                  <Play className="h-4 w-4 text-white" />
                </div>
              )}
            </div>
          ) : (
            <div className="aspect-video bg-gradient-to-br from-blue-50 to-indigo-50 rounded-md flex items-center justify-center">
              <p className="text-sm text-blue-900 font-semibold px-4 text-center line-clamp-2">
                {ad.title || 'Ad Preview'}
              </p>
            </div>
          )}

          {/* Ad Info */}
          <div className="space-y-2">
            <h4 className="font-semibold text-sm line-clamp-2">
              {ad.title || 'Untitled Ad'}
            </h4>
            <Badge variant="outline" className="text-xs">
              {ad.platform}
            </Badge>
            <p className="text-xs font-mono text-muted-foreground">
              ID: {ad.id}
            </p>
          </div>

          {/* View Button */}
          <Button
            size="sm"
            variant="secondary"
            className="w-full gap-2"
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
          >
            <Eye className="h-4 w-4" />
            View Analysis
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Component for formatted metadata display
function MetadataDisplay({ metadata }: { metadata: ReportMetadata | string }) {
  const parsedMetadata = typeof metadata === 'string'
    ? (() => {
        try {
          return JSON.parse(metadata);
        } catch {
          return null;
        }
      })()
    : metadata;

  if (!parsedMetadata || typeof parsedMetadata !== 'object') {
    return (
      <div className="text-sm bg-muted p-4 rounded-lg">
        <pre className="whitespace-pre-wrap overflow-x-auto">
          {typeof metadata === 'string' ? metadata : JSON.stringify(metadata, null, 2)}
        </pre>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Object.entries(parsedMetadata).map(([key, value]) => {
        if (value === null || value === undefined) return null;

        return (
          <div key={key} className="space-y-2">
            <div className="flex items-center gap-2">
              {key.toLowerCase().includes('time') || key.toLowerCase().includes('duration') ? (
                <Clock className="h-4 w-4 text-muted-foreground" />
              ) : key.toLowerCase().includes('count') || key.toLowerCase().includes('total') ? (
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Info className="h-4 w-4 text-muted-foreground" />
              )}
              <h4 className="font-semibold text-sm capitalize">
                {key.replace(/_/g, ' ').replace(/-/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
              </h4>
            </div>
            <div className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
              {typeof value === 'object' ? (
                <pre className="whitespace-pre-wrap overflow-x-auto text-xs">
                  {JSON.stringify(value, null, 2)}
                </pre>
              ) : (
                <p>{String(value)}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ReportDetailPage({ params }: PageProps) {
  const [report, setReport] = useState<Report | null>(null);
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAds, setLoadingAds] = useState(false);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const [adDialogOpen, setAdDialogOpen] = useState(false);

  // Initialize and fetch report data
  useEffect(() => {
    params.then(async ({ id: reportId }) => {

      try {
        setLoading(true);
        const response = await fetch(`/api/reports/${reportId}`);
        const data = await response.json();

        if (data.success && data.report) {
          setReport(data.report);
          logger.info('Report fetched successfully', {
            reportId,
            adCount: data.report.adIds?.length || 0,
          });

          // Fetch ad details for each ad ID
          if (data.report.adIds && data.report.adIds.length > 0) {
            setLoadingAds(true);
            const adPromises = data.report.adIds.map(async (adId: string) => {
              try {
                const adResponse = await fetch(`/api/ads/${adId}`);
                if (adResponse.ok) {
                  return await adResponse.json();
                }
                return null;
              } catch (error) {
                logger.error('Error fetching ad', {
                  adId,
                  error,
                  errorMessage: error instanceof Error ? error.message : 'Unknown error',
                });
                return null;
              }
            });

            const fetchedAds = await Promise.all(adPromises);
            const validAds = fetchedAds.filter((ad): ad is Ad => ad !== null);
            setAds(validAds);
            setLoadingAds(false);
          }
        } else {
          logger.warn('Report not found', { reportId });
          notFound();
        }
      } catch (error) {
        logger.error('Error fetching report', {
          reportId,
          error,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        });
        notFound();
      } finally {
        setLoading(false);
      }
    });
  }, [params]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };


  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Published':
        return 'default';
      case 'Draft':
        return 'secondary';
      case 'Archived':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getTypeVariant = (type: string) => {
    switch (type) {
      case 'Bulk Analysis':
        return 'default';
      case 'Component Analysis':
        return 'secondary';
      case 'Landing Page Analysis':
        return 'outline';
      default:
        return 'default';
    }
  };

  const handleViewAd = (ad: Ad) => {
    setSelectedAd(ad);
    setAdDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!report) {
    return null;
  }

  return (
    <div className="space-y-6 p-6">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2">
        <Link href="/dashboard/reports">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Reports
          </Button>
        </Link>
      </div>

      {/* Header Section */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-3">
            <h1 className="text-3xl font-bold">{report.name}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={getTypeVariant(report.type)}>{report.type}</Badge>
              <Badge variant={getStatusVariant(report.status)}>{report.status}</Badge>
              {report.analysisType && (
                <Badge variant="outline">
                  {report.analysisType
                    .split('-')
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ')}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {formatDate(report.date)}
              </div>
              {report.competitorName && (
                <>
                  <Separator orientation="vertical" className="h-4" />
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    {report.competitorName}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Main Content */}
      <div className="space-y-6">
        {/* Results Section */}
        {report.results && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Analysis Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResultsRenderer results={report.results} analysisType={report.analysisType || ''} />
            </CardContent>
          </Card>
        )}

        {/* Insights Section */}
        {report.insights && report.insights.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Info className="h-5 w-5" />
                Key Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {report.insights.map((insight, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="text-primary mt-1 text-lg">•</span>
                    <span className="text-sm flex-1">{insight}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Analyzed Ads Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5" />
              Analyzed Ads
              {ads.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {ads.length}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingAds ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : ads.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ads.map((ad) => (
                  <AdPreviewCard key={ad.id} ad={ad} onClick={() => handleViewAd(ad)} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No ads analyzed in this report.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Metadata Section */}
        {report.metadata && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Additional Information</CardTitle>
            </CardHeader>
            <CardContent>
              <MetadataDisplay metadata={report.metadata} />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Ad Detail Dialog */}
      {selectedAd && (
        <AdDetailDialog ad={selectedAd} open={adDialogOpen} onOpenChange={setAdDialogOpen} />
      )}
    </div>
  );
}
