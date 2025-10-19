'use client';

import { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ComponentAnalysisAspect, Ad } from '@/lib/dashboard/types';
import { formatDistanceToNow } from 'date-fns';

interface ComponentAnalysisFormProps {
  competitorId: string;
  onAspectChange: (aspect: ComponentAnalysisAspect) => void;
  onAdSelectionChange: (adIds: string[]) => void;
}

const ASPECTS: Array<{ value: ComponentAnalysisAspect; label: string; description: string }> = [
  {
    value: 'hook',
    label: 'Hook',
    description: 'Opening moments that grab attention and stop the scroll',
  },
  {
    value: 'cta',
    label: 'Call to Action',
    description: 'Specific asks or actions viewers should take',
  },
  {
    value: 'problem-solution',
    label: 'Problem-Solution',
    description: 'How pain points are presented and solutions are positioned',
  },
  {
    value: 'social-proof',
    label: 'Social Proof',
    description: 'Testimonials, reviews, customer counts, and trust signals',
  },
  {
    value: 'visual-elements',
    label: 'Visual Elements',
    description: 'Design choices, colors, imagery, and visual hierarchy',
  },
  {
    value: 'messaging',
    label: 'Messaging',
    description: 'Core message, tone, language, and value proposition',
  },
];

export function ComponentAnalysisForm({
  competitorId,
  onAspectChange,
  onAdSelectionChange,
}: ComponentAnalysisFormProps) {
  const [selectedAspect, setSelectedAspect] = useState<ComponentAnalysisAspect>('hook');
  const [selectedAdIds, setSelectedAdIds] = useState<string[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAds = async () => {
      try {
        setLoading(true);
        // Fetch all ads for the competitor
        const response = await fetch(`/api/ads?competitorId=${competitorId}`);
        if (response.ok) {
          const data = await response.json();
          // Filter out video ads - only image and text ads can be analyzed
          const imageTextAds = (data.ads || []).filter((ad: Ad) => ad.adType !== 'video');
          setAds(imageTextAds);
        }
      } catch (error) {
        console.error('Failed to fetch ads:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAds();
  }, [competitorId]);

  const handleAspectChange = (value: string) => {
    const aspect = value as ComponentAnalysisAspect;
    setSelectedAspect(aspect);
    onAspectChange(aspect);
  };

  const handleAdToggle = (adId: string, checked: boolean) => {
    const newSelection = checked
      ? [...selectedAdIds, adId]
      : selectedAdIds.filter((id) => id !== adId);
    setSelectedAdIds(newSelection);
    onAdSelectionChange(newSelection);
  };

  const handleSelectAll = () => {
    const allAdIds = ads.map((ad) => ad.id);
    setSelectedAdIds(allAdIds);
    onAdSelectionChange(allAdIds);
  };

  const handleDeselectAll = () => {
    setSelectedAdIds([]);
    onAdSelectionChange([]);
  };

  // Initialize aspect on mount
  useEffect(() => {
    onAspectChange(selectedAspect);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Analysis Aspect</Label>
        <RadioGroup value={selectedAspect} onValueChange={handleAspectChange}>
          <div className="space-y-3">
            {ASPECTS.map((aspect) => (
              <div key={aspect.value} className="flex items-start space-x-3">
                <RadioGroupItem value={aspect.value} id={aspect.value} className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor={aspect.value} className="font-medium cursor-pointer">
                    {aspect.label}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">{aspect.description}</p>
                </div>
              </div>
            ))}
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Select Ads to Analyze</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSelectAll}
              disabled={loading || ads.length === 0}
            >
              Select All
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDeselectAll}
              disabled={loading || selectedAdIds.length === 0}
            >
              Deselect All
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center space-x-3 p-3 border rounded-lg">
                <Skeleton className="h-4 w-4" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : ads.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center border rounded-lg">
            No image or text ads with analysis found. Only image and text ads can be analyzed.
          </p>
        ) : (
          <ScrollArea className="h-[300px] border rounded-lg p-2">
            <div className="space-y-2">
              {ads.map((ad) => (
                <div
                  key={ad.id}
                  className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent transition-colors"
                >
                  <Checkbox
                    id={`ad-${ad.id}`}
                    checked={selectedAdIds.includes(ad.id)}
                    onCheckedChange={(checked) => handleAdToggle(ad.id, checked as boolean)}
                  />
                  <div className="flex-1 min-w-0">
                    <Label
                      htmlFor={`ad-${ad.id}`}
                      className="font-medium cursor-pointer block mb-1"
                    >
                      {ad.title || 'Untitled Ad'}
                    </Label>
                    <div className="flex flex-wrap gap-2 items-center text-xs text-muted-foreground">
                      <Badge variant="secondary" className="text-xs">
                        {ad.platform}
                      </Badge>
                      <span>
                        {formatDistanceToNow(new Date(ad.detectedDate), { addSuffix: true })}
                      </span>
                      {ad.impressionsLowerBound && (
                        <span>
                          {ad.impressionsLowerBound.toLocaleString()}
                          {ad.impressionsUpperBound
                            ? `-${ad.impressionsUpperBound.toLocaleString()}`
                            : '+'}{' '}
                          impressions
                        </span>
                      )}
                    </div>
                  </div>
                  {ad.imageUrl && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ad.imageUrl}
                        alt={ad.title}
                        className="w-16 h-16 object-cover rounded"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        {!loading && ads.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {selectedAdIds.length} of {ads.length} ads selected
          </p>
        )}
      </div>
    </div>
  );
}
