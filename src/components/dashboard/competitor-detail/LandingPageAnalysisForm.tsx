'use client';

import React, { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ExternalLink } from 'lucide-react';
import { Ad } from '@/lib/dashboard/types';

interface LandingPageAnalysisFormProps {
  competitorId: string;
  onLandingPageChange: (url: string) => void;
  onAdSelectionChange: (adIds: string[]) => void;
}

interface LandingPageGroup {
  url: string;
  adCount: number;
  ads: Ad[];
}

export function LandingPageAnalysisForm({
  competitorId,
  onLandingPageChange,
  onAdSelectionChange,
}: LandingPageAnalysisFormProps) {
  const [selectedLandingPageUrl, setSelectedLandingPageUrl] = useState<string>('');
  const [landingPageGroups, setLandingPageGroups] = useState<LandingPageGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdsWithLandingPages = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/ads?competitorId=${competitorId}`);
        if (response.ok) {
          const data = await response.json();
          const ads: Ad[] = data.ads || [];

          // Extract unique landing page URLs
          const landingPageMap = new Map<string, Ad[]>();

          ads.forEach((ad) => {
            // Check if ad has clickThroughUrl
            if (ad.clickThroughUrl) {
              const url = ad.clickThroughUrl;
              if (!landingPageMap.has(url)) {
                landingPageMap.set(url, []);
              }
              landingPageMap.get(url)!.push(ad);
            }

            // Check variations for clickThroughUrl (variations use clickUrl)
            if (ad.variations && ad.variations.length > 0) {
              ad.variations.forEach((variation) => {
                if (variation.clickUrl) {
                  const url = variation.clickUrl;
                  if (!landingPageMap.has(url)) {
                    landingPageMap.set(url, []);
                  }
                  // Only add if not already added
                  if (!landingPageMap.get(url)!.some((a) => a.id === ad.id)) {
                    landingPageMap.get(url)!.push(ad);
                  }
                }
              });
            }
          });

          // Convert map to array of groups
          const groups: LandingPageGroup[] = Array.from(landingPageMap.entries())
            .map(([url, ads]) => ({
              url,
              adCount: ads.length,
              ads,
            }))
            .sort((a, b) => b.adCount - a.adCount); // Sort by ad count descending

          setLandingPageGroups(groups);
        }
      } catch (error) {
        console.error('Failed to fetch ads with landing pages:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdsWithLandingPages();
  }, [competitorId]);

  const handleLandingPageChange = (url: string) => {
    setSelectedLandingPageUrl(url);
    onLandingPageChange(url);

    // Find all ads associated with this landing page URL and pass their IDs to parent
    const group = landingPageGroups.find(g => g.url === url);
    if (group) {
      onAdSelectionChange(group.ads.map(ad => ad.id));
    }
  };

  const truncateUrl = (url: string, maxLength: number = 60) => {
    if (url.length <= maxLength) return url;
    return url.substring(0, maxLength) + '...';
  };

  return (
    <div className="space-y-2">
      <Label>Select Landing Page to Analyze</Label>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : landingPageGroups.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No ads with landing pages found for this competitor.
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Ads need to have click-through URLs to be analyzed.
            </p>
          </CardContent>
        </Card>
      ) : (
        <RadioGroup value={selectedLandingPageUrl} onValueChange={handleLandingPageChange}>
          <ScrollArea className="h-[400px]">
            <div className="space-y-3 pr-4">
              {landingPageGroups.map((group) => (
                <Card
                  key={group.url}
                  className={`cursor-pointer transition-colors hover:bg-accent ${
                    selectedLandingPageUrl === group.url ? 'border-primary border-2' : ''
                  }`}
                  onClick={() => handleLandingPageChange(group.url)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <RadioGroupItem value={group.url} id={group.url} className="mt-1" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <Label
                              htmlFor={group.url}
                              className="font-medium cursor-pointer block break-all"
                              title={group.url}
                            >
                              {truncateUrl(group.url)}
                            </Label>
                          </div>
                          <a
                            href={group.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            title="Open in new tab"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {group.adCount} {group.adCount === 1 ? 'ad' : 'ads'}
                          </Badge>
                          {group.ads.length > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {group.ads[0].platform}
                            </span>
                          )}
                        </div>

                        {group.ads.length > 0 && group.ads.some((ad) => ad.imageUrl) && (
                          <div className="flex gap-2 mt-2">
                            {group.ads
                              .filter((ad) => ad.imageUrl)
                              .slice(0, 3)
                              .map((ad) => (
                                <React.Fragment key={ad.id}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={ad.imageUrl}
                                    alt="Ad preview"
                                    className="w-12 h-12 object-cover rounded"
                                  />
                                </React.Fragment>
                              ))}
                            {group.ads.filter((ad) => ad.imageUrl).length > 3 && (
                              <div className="w-12 h-12 flex items-center justify-center bg-muted rounded text-xs text-muted-foreground">
                                +{group.ads.filter((ad) => ad.imageUrl).length - 3}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </RadioGroup>
      )}

      {!loading && landingPageGroups.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {landingPageGroups.length} unique landing page
          {landingPageGroups.length === 1 ? '' : 's'} found
        </p>
      )}
    </div>
  );
}
