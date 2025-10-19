'use client';

import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, Search, Image as ImageIcon, PlayCircle } from 'lucide-react';
import { AdFormat } from '@/lib/dashboard/types';
import {
  AD_FORMATS,
  PLATFORM_DISPLAY_NAMES,
  getFormatDisplayName,
  estimateLatency
} from '@/lib/dashboard/ad-format-utils';

interface AdFormatSelectorProps {
  selectedFormats: AdFormat[];
  onFormatsChange: (formats: AdFormat[]) => void;
  error?: string;
}

/**
 * Component for selecting which ad formats to scrape
 * Provides checkboxes for TEXT, IMAGE, and VIDEO formats
 * Default selection is TEXT only
 */
export function AdFormatSelector({
  selectedFormats,
  onFormatsChange,
  error
}: AdFormatSelectorProps) {

  const handleFormatToggle = (format: AdFormat, checked: boolean) => {
    if (checked) {
      onFormatsChange([...selectedFormats, format]);
    } else {
      onFormatsChange(selectedFormats.filter(f => f !== format));
    }
  };

  const estimatedLatency = estimateLatency(selectedFormats);

  // Format icons mapping
  const formatIcons: Record<AdFormat, React.ReactNode> = {
    TEXT: <Search className="w-4 h-4" />,
    IMAGE: <ImageIcon className="w-4 h-4" />,
    VIDEO: <PlayCircle className="w-4 h-4" />,
  };

  // Format descriptions
  const formatDescriptions: Record<AdFormat, string> = {
    TEXT: 'Text ads from Google Search results',
    IMAGE: 'Image ads from Display Network',
    VIDEO: 'Video ads from YouTube',
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <Label className="text-base font-medium">Ad Formats to Scrape</Label>

        <div className="space-y-3">
          {Object.values(AD_FORMATS).map((format) => (
            <div key={format} className="flex items-start space-x-3">
              <Checkbox
                id={`format-${format}`}
                checked={selectedFormats.includes(format)}
                onCheckedChange={(checked) => handleFormatToggle(format, checked as boolean)}
                className="mt-1"
              />
              <div className="flex-1">
                <Label
                  htmlFor={`format-${format}`}
                  className="flex items-center gap-2 font-medium cursor-pointer"
                >
                  {formatIcons[format]}
                  {getFormatDisplayName(format)}
                </Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {formatDescriptions[format]} • Platform: {PLATFORM_DISPLAY_NAMES[format]}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Validation error */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Latency warning */}
      {selectedFormats.length > 0 && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              <div>
                <strong>Selected formats:</strong> {selectedFormats.map(getFormatDisplayName).join(', ')}
              </div>
              <div>
                <strong>Estimated processing time:</strong> ~{estimatedLatency} seconds
              </div>
              {selectedFormats.length === 0 && (
                <div className="text-yellow-600 dark:text-yellow-500 mt-2">
                  No formats selected will retrieve all ad types (highest latency).
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Helper text */}
      <p className="text-sm text-muted-foreground">
        Select at least one ad format to scrape. Multiple formats will be retrieved in a single request.
        Results are limited to 30 ads total, shared across all selected formats.
      </p>
    </div>
  );
}