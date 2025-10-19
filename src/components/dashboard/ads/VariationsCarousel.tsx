'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { ApifyVariation } from '@/lib/dashboard/types';
import { generateProxyUrl, shouldProxyUrl } from '@/lib/dashboard/image-proxy-utils';

interface VariationsCarouselProps {
  variations: ApifyVariation[];
  isTextAd?: boolean;
  isImageAd?: boolean;
  currentIndex?: number;
  onIndexChange?: (index: number) => void;
}

export function VariationsCarousel({
  variations,
  isTextAd = false,
  isImageAd = false,
  currentIndex: controlledIndex,
  onIndexChange
}: VariationsCarouselProps) {
  const [internalIndex, setInternalIndex] = useState(0);

  // Use controlled index if provided, otherwise use internal state
  const currentIndex = controlledIndex !== undefined ? controlledIndex : internalIndex;

  if (!variations || variations.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-4">
        No variations available
      </div>
    );
  }

  const handlePrevious = () => {
    const newIndex = currentIndex === 0 ? variations.length - 1 : currentIndex - 1;
    if (onIndexChange) {
      onIndexChange(newIndex);
    } else {
      setInternalIndex(newIndex);
    }
  };

  const handleNext = () => {
    const newIndex = currentIndex === variations.length - 1 ? 0 : currentIndex + 1;
    if (onIndexChange) {
      onIndexChange(newIndex);
    } else {
      setInternalIndex(newIndex);
    }
  };

  const currentVariation = variations[currentIndex];

  return (
    <div className="space-y-4">
      {/* Navigation Header */}
      {variations.length > 1 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrevious}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium">
              Variation {currentIndex + 1} of {variations.length}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNext}
              className="h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Variation Content */}
      <div className="border rounded-lg p-4 space-y-3">
        {/* Headline */}
        <div>
          <p className="text-xs text-muted-foreground mb-1">Headline</p>
          <p className="font-semibold text-sm">
            {currentVariation.headline || 'No headline'}
          </p>
        </div>

        {/* Description/Body */}
        {(currentVariation.description || currentVariation.body) && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Description</p>
            <p className="text-sm leading-relaxed">
              {currentVariation.description || currentVariation.body}
            </p>
          </div>
        )}

        {/* CTA (Call-to-action) */}
        {currentVariation.cta && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Call to Action</p>
            <p className="text-sm font-medium">
              {currentVariation.cta}
            </p>
          </div>
        )}

        {/* Click URL */}
        {currentVariation.clickUrl && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Landing Page</p>
            <a
              href={currentVariation.clickUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-blue-600 hover:underline text-sm break-all"
            >
              {currentVariation.clickUrl}
              <ExternalLink className="h-3 w-3 flex-shrink-0" />
            </a>
          </div>
        )}

        {/* Image for non-text ads and TEXT ads with images */}
        {(currentVariation.imageUrl || currentVariation.logoUri) && (
          <div className="mt-4">
            <p className="text-xs text-muted-foreground mb-2">Creative Image</p>
            <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-center">
              {(() => {
                // Get the original image URL
                const originalImageUrl = currentVariation.imageUrl || currentVariation.logoUri;

                // For TEXT and IMAGE ads, check if we need to proxy the image URL
                // Avoid double-proxying URLs that are already proxied
                let displayImageUrl = originalImageUrl;
                if ((isTextAd || isImageAd) && originalImageUrl) {
                  // Check if the URL is already proxied (starts with /api/proxy-image)
                  const isAlreadyProxied = originalImageUrl.startsWith('/api/proxy-image');

                  if (!isAlreadyProxied && shouldProxyUrl(originalImageUrl)) {
                    displayImageUrl = generateProxyUrl(originalImageUrl);
                  }
                }

                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={displayImageUrl}
                    alt={currentVariation.headline || 'Ad variation'}
                    className="max-w-full max-h-48 object-contain"
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={(e) => {
                      console.warn('Failed to load variation image:', {
                        displayUrl: displayImageUrl,
                        originalUrl: originalImageUrl,
                        variationIndex: currentIndex,
                        wasProxied: shouldProxyUrl(originalImageUrl || ''),
                        isTextAd,
                        isImageAd
                      });
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* Variation Indicators */}
      {variations.length > 1 && (
        <div className="flex justify-center gap-1">
          {variations.map((_, index) => (
            <button
              key={index}
              onClick={() => {
                if (onIndexChange) {
                  onIndexChange(index);
                } else {
                  setInternalIndex(index);
                }
              }}
              className={`h-1.5 rounded-full transition-all ${
                index === currentIndex
                  ? 'w-6 bg-primary'
                  : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'
              }`}
              aria-label={`Go to variation ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}