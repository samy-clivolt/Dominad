'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Ad } from '@/lib/dashboard/types';
import { formatRelativeDate, formatImpressionRange, getStatusColor, formatNumber } from '@/lib/dashboard/utils';
import { extractYouTubeVideoId, fetchYouTubeVideoMetadata, YouTubeVideoMetadata } from '@/lib/dashboard/youtube-utils';
import { generateProxyUrl, shouldProxyUrl } from '@/lib/dashboard/image-proxy-utils';
import { ExternalLink, Play, Calendar, Eye, Layers, Search, Image as ImageIcon } from 'lucide-react';
import { useState, useEffect } from 'react';

interface AdCardProps {
  ad: Ad;
  onClick?: () => void;
}

export function AdCard({ ad, onClick }: AdCardProps) {
  const [imageError, setImageError] = useState(false);
  const [fallbackImageUrl, setFallbackImageUrl] = useState<string | undefined>();
  const [youtubeMetadata, setYoutubeMetadata] = useState<YouTubeVideoMetadata | null>(null);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const isVideoAd = ad.adType === 'video';
  const isTextAd = ad.adType === 'text';
  const isImageAd = ad.adType === 'image';
  const variationCount = ad.variations?.length || 1;

  // Handle image error by trying alternative variations as last resort
  useEffect(() => {
    if (imageError && (isImageAd || isTextAd)) {
      // Only try alternative variations if the primary imageUrl fails
      // The transformer already provides the best imageUrl from first variation
      const alternativeImageUrl = ad.variations?.find(v => v.imageUrl && v.imageUrl !== ad.imageUrl)?.imageUrl;
      if (alternativeImageUrl && alternativeImageUrl !== fallbackImageUrl) {
        setFallbackImageUrl(alternativeImageUrl);
        setImageError(false); // Reset error to try the fallback
        console.info('Image load failed, trying alternative variation:', alternativeImageUrl);
      }
      // Note: We no longer fall back to previewUrl since transformer handles this
    }
  }, [imageError, isImageAd, isTextAd, ad.variations, ad.imageUrl, fallbackImageUrl]);

  // Fetch YouTube metadata if this is a video ad with a videoUrl
  useEffect(() => {
    const fetchMetadata = async () => {
      if (!ad.videoUrl || !isVideoAd) return;

      const videoId = extractYouTubeVideoId(ad.videoUrl);
      if (!videoId) {
        console.warn('Could not extract video ID from videoUrl:', ad.videoUrl);
        return;
      }

      setIsLoadingMetadata(true);
      try {
        const metadata = await fetchYouTubeVideoMetadata(videoId);
        setYoutubeMetadata(metadata);
      } catch (error) {
        console.error('Error fetching YouTube metadata:', error);
      } finally {
        setIsLoadingMetadata(false);
      }
    };

    fetchMetadata();
  }, [ad.videoUrl, isVideoAd]);

  // Determine which thumbnail to use - trust ad.imageUrl first since transformer provides the best option
  const rawThumbnailUrl = ad.imageUrl || fallbackImageUrl || youtubeMetadata?.thumbnailUrl;

  // Apply proxy if needed for CORS-restricted domains
  const thumbnailUrl = rawThumbnailUrl && shouldProxyUrl(rawThumbnailUrl)
    ? generateProxyUrl(rawThumbnailUrl)
    : rawThumbnailUrl;

  // Extract headline from variations
  const headline = ad.variations?.[0]?.headline || ad.title;

  // Extract publication date from regionStats
  const publicationDate = ad.regionStats?.[0]?.firstShown;

  // Calculate total impressions from regionStats
  const totalImpressions = ad.regionStats?.reduce(
    (acc, stat) => {
      if (!stat.impressions) return acc;
      return {
        lowerBound: acc.lowerBound + (stat.impressions.lowerBound || 0),
        upperBound: acc.upperBound + (stat.impressions.upperBound || 0),
      };
    },
    { lowerBound: 0, upperBound: 0 }
  );

  const impressionText = formatImpressionRange(
    totalImpressions?.lowerBound,
    totalImpressions?.upperBound
  );

  return (
    <Card
      className="hover:shadow-md transition-all cursor-pointer group"
      onClick={onClick}
    >
      <CardHeader className="p-0 relative">
        {thumbnailUrl && !imageError ? (
          <div className="aspect-video bg-muted rounded-t-lg overflow-hidden relative">
            {isVideoAd ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailUrl}
                  alt={headline}
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                />
                <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-full p-2">
                  <Play className="h-4 w-4 text-white" />
                </div>
                {isLoadingMetadata && (
                  <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                  </div>
                )}
              </>
            ) : isImageAd ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailUrl}
                  alt={headline}
                  className="w-full h-full object-contain"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => {
                    console.warn('Image ad failed to load:', {
                      proxiedUrl: thumbnailUrl,
                      originalUrl: rawThumbnailUrl,
                      wasProxied: shouldProxyUrl(rawThumbnailUrl || '')
                    });
                    setImageError(true);
                  }}
                />
                <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-full p-2">
                  <ImageIcon className="h-4 w-4 text-white" />
                </div>
              </>
            ) : isTextAd ? (
              <>
                {/* Text ads with images - display the image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailUrl}
                  alt={headline}
                  className="w-full h-full object-contain"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => {
                    console.warn('Text ad image failed to load:', {
                      proxiedUrl: thumbnailUrl,
                      originalUrl: rawThumbnailUrl,
                      wasProxied: shouldProxyUrl(rawThumbnailUrl || '')
                    });
                    setImageError(true);
                  }}
                />
                <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm rounded-full p-2">
                  <Search className="h-4 w-4 text-white" />
                </div>
                {/* Variations badge */}
                {variationCount > 1 && (
                  <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                    <Layers className="h-3 w-3" />
                    {variationCount} variations
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Other ad types */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailUrl}
                  alt={headline}
                  className="w-full h-full object-contain"
                  onError={() => {
                    console.warn('Ad image failed to load:', {
                      proxiedUrl: thumbnailUrl,
                      originalUrl: rawThumbnailUrl,
                      wasProxied: shouldProxyUrl(rawThumbnailUrl || ''),
                      adType: ad.adType
                    });
                    setImageError(true);
                  }}
                />
              </>
            )}
            {/* Variations badge */}
            {variationCount > 1 && (
              <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                <Layers className="h-3 w-3" />
                {variationCount} variations
              </div>
            )}
          </div>
        ) : (
          // Fallback for all ad types when no image
          <div className={`aspect-video ${isTextAd ? 'bg-gradient-to-br from-blue-50 to-indigo-50' : 'bg-gradient-to-br from-gray-50 to-gray-100'} rounded-t-lg flex items-center justify-center relative`}>
            <div className="text-center p-4">
              {isImageAd && <ImageIcon className="h-8 w-8 text-gray-400 mb-2 mx-auto opacity-50" />}
              {isVideoAd && <Play className="h-8 w-8 text-gray-400 mb-2 mx-auto opacity-50" />}
              {isTextAd && <Search className="h-8 w-8 text-blue-400 mb-2 mx-auto opacity-50" />}
              <p className={`font-semibold text-sm ${isTextAd ? 'text-blue-900' : 'text-gray-700'} line-clamp-3`}>
                {headline}
              </p>
            </div>
            {/* Variations badge */}
            {variationCount > 1 && (
              <div className="absolute top-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                <Layers className="h-3 w-3" />
                {variationCount} variations
              </div>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        {/* Headline */}
        <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
          {headline}
        </h3>

        {/* Description */}
        <p className="text-xs text-muted-foreground line-clamp-2">
          {ad.description}
        </p>

        {/* Metadata Section */}
        <div className="space-y-2 pt-2 border-t">
          {/* Publication Date */}
          {publicationDate && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>Published {formatRelativeDate(publicationDate)}</span>
            </div>
          )}

          {/* View Count - Only for video ads */}
          {isVideoAd && youtubeMetadata?.viewCount && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Eye className="h-3 w-3" />
              <span>{formatNumber(youtubeMetadata.viewCount)} views</span>
            </div>
          )}

          {/* Impressions */}
          {impressionText !== 'No data' && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Eye className="h-3 w-3" />
              <span>{impressionText} impressions</span>
            </div>
          )}
        </div>

        {/* Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="text-xs">
            {/* Map ad type to platform display name */}
            {isTextAd ? 'Google Search' : isImageAd ? 'Display' : isVideoAd ? 'YouTube' : ad.platform}
          </Badge>
          <Badge className={getStatusColor(ad.status)}>
            {ad.status}
          </Badge>
          {ad.adType && (
            <Badge variant="secondary" className="text-xs capitalize">
              {ad.adType}
            </Badge>
          )}
        </div>
      </CardContent>
      <CardFooter className="px-4 pb-4 pt-0 flex items-center justify-between text-xs text-muted-foreground">
        <span>Detected {formatRelativeDate(ad.detectedDate)}</span>
        <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
      </CardFooter>
    </Card>
  );
}
