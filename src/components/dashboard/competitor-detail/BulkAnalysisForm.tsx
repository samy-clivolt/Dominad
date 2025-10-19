'use client';

import { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { MultiSelect, MultiSelectOption } from '@/components/ui/multi-select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Ad, AdFilterOptions } from '@/lib/dashboard/types';
import { logger } from '@/lib/logger';

interface BulkAnalysisFormProps {
  competitorId: string;
  onFiltersChange: (filters: AdFilterOptions) => void;
  onAdSelectionChange: (adIds: string[]) => void;
}

const REGIONS: MultiSelectOption[] = [
  { value: 'US', label: 'United States' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'CA', label: 'Canada' },
  { value: 'AU', label: 'Australia' },
  { value: 'FR', label: 'France' },
  { value: 'DE', label: 'Germany' },
  { value: 'ES', label: 'Spain' },
  { value: 'IT', label: 'Italy' },
  { value: 'NL', label: 'Netherlands' },
  { value: 'BE', label: 'Belgium' },
  { value: 'SE', label: 'Sweden' },
  { value: 'NO', label: 'Norway' },
  { value: 'DK', label: 'Denmark' },
  { value: 'FI', label: 'Finland' },
  { value: 'CH', label: 'Switzerland' },
  { value: 'AT', label: 'Austria' },
  { value: 'IE', label: 'Ireland' },
  { value: 'NZ', label: 'New Zealand' },
  { value: 'SG', label: 'Singapore' },
  { value: 'JP', label: 'Japan' },
];

export function BulkAnalysisForm({ competitorId, onFiltersChange, onAdSelectionChange }: BulkAnalysisFormProps) {
  const [regions, setRegions] = useState<string[]>([]);
  const [impressionsMin, setImpressionsMin] = useState<string>('');
  const [impressionsMax, setImpressionsMax] = useState<string>('');
  const [dateRangeStart, setDateRangeStart] = useState<string>('');
  const [dateRangeEnd, setDateRangeEnd] = useState<string>('');
  const [activityLengthDays, setActivityLengthDays] = useState<number[]>([0]);

  // Ad selection state
  const [ads, setAds] = useState<Ad[]>([]);
  const [selectedAdIds, setSelectedAdIds] = useState<string[]>([]);
  const [isLoadingAds, setIsLoadingAds] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = () => {
    const filters: AdFilterOptions = {
      regions: regions.length > 0 ? regions : undefined,
      impressionsMin: impressionsMin ? parseInt(impressionsMin, 10) : undefined,
      impressionsMax: impressionsMax ? parseInt(impressionsMax, 10) : undefined,
      dateRangeStart: dateRangeStart || undefined,
      dateRangeEnd: dateRangeEnd || undefined,
      activityLengthDays: activityLengthDays[0] > 0 ? activityLengthDays[0] : undefined,
    };
    onFiltersChange(filters);
  };

  const handleRegionsChange = (newRegions: string[]) => {
    setRegions(newRegions);
    setTimeout(handleChange, 0);
  };

  const handleImpressionsMinChange = (value: string) => {
    setImpressionsMin(value);
    setTimeout(handleChange, 0);
  };

  const handleImpressionsMaxChange = (value: string) => {
    setImpressionsMax(value);
    setTimeout(handleChange, 0);
  };

  const handleDateStartChange = (value: string) => {
    setDateRangeStart(value);
    setTimeout(handleChange, 0);
  };

  const handleDateEndChange = (value: string) => {
    setDateRangeEnd(value);
    setTimeout(handleChange, 0);
  };

  const handleActivityLengthChange = (value: number[]) => {
    setActivityLengthDays(value);
    setTimeout(handleChange, 0);
  };

  // Fetch ads with existing analysis only
  useEffect(() => {
    const fetchAds = async () => {
      setIsLoadingAds(true);
      setError(null);
      try {
        logger.info('Fetching ads with existing analysis for bulk report', { competitorId });
        const response = await fetch(
          `/api/ads?competitorId=${competitorId}&withAnalysisOnly=true`
        );

        if (!response.ok) {
          throw new Error('Failed to fetch ads');
        }

        const data = await response.json();
        // Filter out video ads - only image and text ads can be analyzed
        const imageTextAds = (data.ads || []).filter((ad: Ad) => ad.adType !== 'video');
        setAds(imageTextAds);
        logger.info('Ads with existing analysis loaded (excluding video)', {
          total: data.ads?.length || 0,
          imageTextAds: imageTextAds.length
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        logger.error('Failed to fetch ads with analysis', { error: err, errorMessage });
        setError(errorMessage);
      } finally {
        setIsLoadingAds(false);
      }
    };

    if (competitorId) {
      fetchAds();
    }
  }, [competitorId]);

  // Update parent when ad selection changes
  useEffect(() => {
    onAdSelectionChange(selectedAdIds);
  }, [selectedAdIds, onAdSelectionChange]);

  const handleAdToggle = (adId: string) => {
    setSelectedAdIds((prev) =>
      prev.includes(adId) ? prev.filter((id) => id !== adId) : [...prev, adId]
    );
  };

  const handleSelectAll = () => {
    if (selectedAdIds.length === ads.length) {
      setSelectedAdIds([]);
    } else {
      setSelectedAdIds(ads.map((ad) => ad.id));
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="regions">Target Regions</Label>
        <MultiSelect
          options={REGIONS}
          selected={regions}
          onChange={handleRegionsChange}
          placeholder="Select regions..."
          emptyText="No regions found."
        />
        <p className="text-xs text-muted-foreground">
          Filter ads by regions where they are shown
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="impressions-min">Impressions Min</Label>
          <Input
            id="impressions-min"
            type="number"
            placeholder="e.g., 1000"
            value={impressionsMin}
            onChange={(e) => handleImpressionsMinChange(e.target.value)}
            min="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="impressions-max">Impressions Max</Label>
          <Input
            id="impressions-max"
            type="number"
            placeholder="e.g., 100000"
            value={impressionsMax}
            onChange={(e) => handleImpressionsMaxChange(e.target.value)}
            min="0"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date-start">Start Date</Label>
          <Input
            id="date-start"
            type="date"
            value={dateRangeStart}
            onChange={(e) => handleDateStartChange(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date-end">End Date</Label>
          <Input
            id="date-end"
            type="date"
            value={dateRangeEnd}
            onChange={(e) => handleDateEndChange(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="activity-length">
          Minimum Activity Length: {activityLengthDays[0]} days
        </Label>
        <Slider
          id="activity-length"
          min={0}
          max={365}
          step={1}
          value={activityLengthDays}
          onValueChange={handleActivityLengthChange}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">
          Filter ads that have been active for at least this many days
        </p>
      </div>

      {/* Ad Selection Section */}
      <div className="space-y-2 border-t pt-4">
        <div className="flex items-center justify-between">
          <Label>Select Ads for Analysis</Label>
          {ads.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSelectAll}
            >
              {selectedAdIds.length === ads.length ? 'Deselect All' : 'Select All'}
            </Button>
          )}
        </div>

        {isLoadingAds ? (
          <div className="text-sm text-muted-foreground">Loading ads...</div>
        ) : error ? (
          <div className="text-sm text-destructive">Error: {error}</div>
        ) : ads.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            No ads with existing analysis found. Please analyze individual ads first before creating a bulk report.
          </div>
        ) : (
          <>
            <div className="text-sm text-muted-foreground mb-2">
              {ads.length} {ads.length === 1 ? 'ad' : 'ads'} with existing analysis (image and text ads only)
              {selectedAdIds.length > 0 && ` (${selectedAdIds.length} selected)`}
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2 border rounded-md p-3">
              {ads.map((ad) => (
                <div key={ad.id} className="flex items-start space-x-2">
                  <Checkbox
                    id={`ad-${ad.id}`}
                    checked={selectedAdIds.includes(ad.id)}
                    onCheckedChange={() => handleAdToggle(ad.id)}
                  />
                  <label
                    htmlFor={`ad-${ad.id}`}
                    className="text-sm leading-none cursor-pointer flex-1"
                  >
                    <div className="font-medium">{ad.title}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {ad.platform} • {ad.adType}
                      {ad.impressionsLowerBound && ` • ${ad.impressionsLowerBound.toLocaleString()}+ impressions`}
                    </div>
                  </label>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
