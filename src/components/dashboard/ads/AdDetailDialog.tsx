"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle, PauseCircle, XCircle, Globe, Youtube, Monitor, Facebook, Instagram, Linkedin, ChevronLeft, ChevronRight } from "lucide-react";
import type { Ad, LandingPageAnalysisResult, ImageAdAnalysisResult, TextAdAnalysisResult } from "@/lib/dashboard/types";
import { formatRelativeDate, getStatusColor, calculateActivityLength } from "@/lib/dashboard/utils";
import { extractYouTubeVideoId, generateYouTubeEmbedUrl, isYouTubeUrl } from "@/lib/dashboard/youtube-utils";
import { AdImpressionsChart } from "./AdImpressionsChart";
import { AdRegionsChart } from "./AdRegionsChart";
import { AdAnalysisCard } from "./AdAnalysisCard";
import { VariationsCarousel } from "./VariationsCarousel";
import { generateProxyUrl, shouldProxyUrl } from '@/lib/dashboard/image-proxy-utils';
import { toast } from 'sonner';

function getPlatformIcon(platform: string) {
  switch (platform) {
    case 'Google Search':
      return Globe;
    case 'Google Display':
      return Monitor;
    case 'YouTube':
      return Youtube;
    case 'Facebook':
      return Facebook;
    case 'Instagram':
      return Instagram;
    case 'LinkedIn':
      return Linkedin;
    default:
      return Globe;
  }
}

interface AdDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ad: Ad | null;
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'Active':
      return CheckCircle;
    case 'Paused':
      return PauseCircle;
    case 'Removed':
      return XCircle;
    default:
      return CheckCircle;
  }
}

export function AdDetailDialog({ open, onOpenChange, ad }: AdDetailDialogProps) {
  const [mediaError, setMediaError] = useState(false);
  const [fallbackImageUrl, setFallbackImageUrl] = useState<string | undefined>();
  const [currentVariationIndex, setCurrentVariationIndex] = useState(0);
  const [imageAnalysis, setImageAnalysis] = useState<ImageAdAnalysisResult | null>(null);
  const [imageAnalysisLoading, setImageAnalysisLoading] = useState(false);
  const [imageAnalysisError, setImageAnalysisError] = useState<string | null>(null);
  const [textAnalysis, setTextAnalysis] = useState<TextAdAnalysisResult | null>(null);
  const [textAnalysisLoading, setTextAnalysisLoading] = useState(false);
  const [textAnalysisError, setTextAnalysisError] = useState<string | null>(null);
  const [landingPageAnalysis, setLandingPageAnalysis] = useState<LandingPageAnalysisResult | null>(null);
  const [landingPageLoading, setLandingPageLoading] = useState(false);
  const [landingPageError, setLandingPageError] = useState<string | null>(null);
  const [autoFetchLoading, setAutoFetchLoading] = useState(false);

  useEffect(() => {
    if (open && ad) {
      setMediaError(false);
      setFallbackImageUrl(undefined);
      setCurrentVariationIndex(0);

      // Reset all analysis states to prevent showing stale data from previous ads
      setImageAnalysis(null);
      setTextAnalysis(null);
      setLandingPageAnalysis(null);
      setImageAnalysisError(null);
      setTextAnalysisError(null);
      setLandingPageError(null);

      // Auto-fetch existing analyses from database
      const fetchExistingAnalyses = async () => {
        if (!ad.id || !ad.competitorId) {
          return;
        }

        try {
          setAutoFetchLoading(true);

          const response = await fetch(
            `/api/ads/${ad.id}/analysis?competitorId=${ad.competitorId}`
          );

          if (response.ok) {
            const data = await response.json();

            if (data.success && data.analyses) {
              // Set analysis states from cached data
              if (data.analyses.image) {
                setImageAnalysis(data.analyses.image);
              }
              if (data.analyses.text) {
                setTextAnalysis(data.analyses.text);
              }
              if (data.analyses.landingPage) {
                setLandingPageAnalysis(data.analyses.landingPage);
              }
            }
          }
        } catch (error) {
          // Silently fail - don't block dialog from opening
          console.error("Failed to fetch existing analyses:", error);
        } finally {
          setAutoFetchLoading(false);
          setImageAnalysisLoading(false);
          setTextAnalysisLoading(false);
          setLandingPageLoading(false);
        }
      };

      // Fetch existing analyses
      fetchExistingAnalyses();
    }
  }, [open, ad]);

  // Handle image error by trying alternative variations as last resort
  useEffect(() => {
    if (mediaError && ad && (ad.adType === 'image' || ad.adType === 'text')) {
      // Only try alternative variations if the primary imageUrl fails
      // The transformer already provides the best imageUrl from first variation
      const alternativeImageUrl = ad.variations?.find(v => v.imageUrl && v.imageUrl !== ad.imageUrl)?.imageUrl;
      if (alternativeImageUrl && alternativeImageUrl !== fallbackImageUrl) {
        setFallbackImageUrl(alternativeImageUrl);
        setMediaError(false); // Reset error to try the fallback
        console.info('Image load failed in dialog, trying alternative variation:', alternativeImageUrl);
      }
      // Note: We no longer fall back to previewUrl since transformer handles this
    }
  }, [mediaError, ad, fallbackImageUrl]);

  const analyzeLandingPage = async (ad: Ad) => {
    if (!ad.clickThroughUrl) {
      return;
    }

    // Check if analysis is already loaded in state
    if (landingPageAnalysis) {
      toast.info("Landing page analysis already loaded");
      return;
    }

    try {
      setLandingPageLoading(true);
      setLandingPageError(null);

      // First, check if analysis already exists
      const checkResponse = await fetch(
        `/api/analyze-landing-page?adId=${ad.id}&competitorId=${ad.competitorId}`
      );

      if (checkResponse.ok) {
        const data = await checkResponse.json();
        if (data.insight && data.insight.landingPageAnalysis) {
          setLandingPageAnalysis(data.insight.landingPageAnalysis as LandingPageAnalysisResult);
          setLandingPageLoading(false);
          return;
        }
      }

      // If no existing analysis, trigger new analysis
      const analyzeResponse = await fetch("/api/analyze-landing-page", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adId: ad.id,
          landingPageUrl: ad.clickThroughUrl,
          competitorId: ad.competitorId,
        }),
      });

      const result = await analyzeResponse.json();

      if (result.success && result.insight && result.insight.landingPageAnalysis) {
        setLandingPageAnalysis(result.insight.landingPageAnalysis as LandingPageAnalysisResult);
      } else {
        setLandingPageError(result.error || "Failed to analyze landing page");
      }
    } catch (error) {
      console.error("Error analyzing landing page:", error);
      setLandingPageError("An error occurred while analyzing the landing page");
    } finally {
      setLandingPageLoading(false);
    }
  };

  const analyzeImage = async (ad: Ad) => {
    if (!ad.imageUrl) {
      return;
    }

    // Check if analysis is already loaded in state
    if (imageAnalysis) {
      toast.info("Image analysis already loaded");
      return;
    }

    try {
      setImageAnalysisLoading(true);
      setImageAnalysisError(null);

      // First, check if analysis already exists
      const checkResponse = await fetch(
        `/api/analyze-image-ad?adId=${ad.id}&competitorId=${ad.competitorId}`
      );

      if (checkResponse.ok) {
        const data = await checkResponse.json();
        if (data.insight && data.insight.imageAnalysis) {
          setImageAnalysis(data.insight.imageAnalysis as ImageAdAnalysisResult);
          setImageAnalysisLoading(false);
          return;
        }
      }

      // If no existing analysis, trigger new analysis
      const analyzeResponse = await fetch("/api/analyze-image-ad", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adId: ad.id,
          imageUrl: ad.imageUrl,
          competitorId: ad.competitorId,
        }),
      });

      const result = await analyzeResponse.json();

      if (result.success && result.insight && result.insight.imageAnalysis) {
        setImageAnalysis(result.insight.imageAnalysis as ImageAdAnalysisResult);
      } else {
        setImageAnalysisError(result.error || "Failed to analyze image");
      }
    } catch (error) {
      console.error("Error analyzing image:", error);
      setImageAnalysisError("An error occurred while analyzing the image");
    } finally {
      setImageAnalysisLoading(false);
    }
  };

  const analyzeText = async (ad: Ad) => {
    // Check if analysis is already loaded in state
    if (textAnalysis) {
      toast.info("Text analysis already loaded");
      return;
    }

    try {
      setTextAnalysisLoading(true);
      setTextAnalysisError(null);

      // First, check if analysis already exists
      const checkResponse = await fetch(
        `/api/analyze-text-ad?adId=${ad.id}&competitorId=${ad.competitorId}`
      );

      if (checkResponse.ok) {
        const data = await checkResponse.json();
        if (data.insight && data.insight.textAnalysis) {
          setTextAnalysis(data.insight.textAnalysis as TextAdAnalysisResult);
          setTextAnalysisLoading(false);
          return;
        }
      }

      // If no existing analysis, trigger new analysis
      // Normalize the URL if it doesn't have a protocol
      const normalizedLandingPageUrl = ad.clickThroughUrl && !ad.clickThroughUrl.startsWith('http')
        ? `https://${ad.clickThroughUrl}`
        : ad.clickThroughUrl;

      const analyzeResponse = await fetch("/api/analyze-text-ad", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adId: ad.id,
          title: ad.title,
          description: ad.description,
          variations: ad.variations,
          competitorId: ad.competitorId,
          landingPageUrl: normalizedLandingPageUrl,
        }),
      });

      const result = await analyzeResponse.json();

      if (result.success && result.insight && result.insight.textAnalysis) {
        setTextAnalysis(result.insight.textAnalysis as TextAdAnalysisResult);
      } else {
        setTextAnalysisError(result.error || "Failed to analyze text ad");
      }
    } catch (error) {
      console.error("Error analyzing text ad:", error);
      setTextAnalysisError("An error occurred while analyzing the text ad");
    } finally {
      setTextAnalysisLoading(false);
    }
  };

  // Main analysis function that determines ad type and calls appropriate analysis
  const analyzeAd = async () => {
    if (!ad) return;

    if (ad.adType === 'image' && ad.imageUrl) {
      await analyzeImage(ad);
    } else if (ad.adType === 'text') {
      await analyzeText(ad);
    }
  };

  if (!ad) {
    return null;
  }

  const PlatformIcon = getPlatformIcon(ad.platform);
  const StatusIcon = getStatusIcon(ad.status);
  const statusColorClass = getStatusColor(ad.status);
  const activityLength = calculateActivityLength(ad.firstSeenDate, ad.lastSeenDate);

  const isVideo = ad.adType === 'video';
  const hasMedia = !!ad.videoUrl || !!ad.imageUrl || ad.variations?.some(v => v.imageUrl || v.logoUri);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!w-[96vw] md:!w-[85vw] lg:!w-[90vw] !max-w-[96vw] md:!max-w-[85vw] lg:!max-w-[1400px] h-[90vh] flex flex-col overflow-hidden overflow-x-hidden">
        <DialogHeader>
          <DialogTitle className="text-2xl pr-8 line-clamp-2">{ad.title}</DialogTitle>
          <DialogDescription className="flex items-center gap-2 pt-2 pb-2">
            <Badge variant="outline" className="gap-1.5">
              <PlatformIcon className="h-3.5 w-3.5" />
              {ad.platform}
            </Badge>
            <Badge className={statusColorClass}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {ad.status}
            </Badge>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-1 space-y-3">
          {/* Top Row: Information + Summary | Performance + Media */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Left Column: Information + Summary */}
            <div className="space-y-3">
              {/* Information Section */}
              <div className="space-y-2">
              <h3 className="text-sm font-semibold">Information</h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                <div>
                  <p className="text-muted-foreground mb-0.5">Ad Type</p>
                  <Badge variant="secondary" className="capitalize text-xs">
                    {ad.adType}
                  </Badge>
                </div>

                <div>
                  <p className="text-muted-foreground mb-0.5">Status</p>
                  <Badge className={statusColorClass}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {ad.status}
                  </Badge>
                </div>

                <div>
                  <p className="text-muted-foreground mb-0.5">First Seen</p>
                  <p>{formatRelativeDate(ad.firstSeenDate)}</p>
                </div>

                <div>
                  <p className="text-muted-foreground mb-0.5">Last Seen</p>
                  <p>{formatRelativeDate(ad.lastSeenDate)}</p>
                </div>

                <div className="col-span-2">
                  <p className="text-muted-foreground mb-0.5">Activity Length</p>
                  <p className="font-medium">{activityLength}</p>
                </div>

                {ad.description && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground mb-0.5">Description</p>
                    <p className="line-clamp-2">{ad.description}</p>
                  </div>
                )}

                {ad.clickThroughUrl && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground mb-0.5">Landing Page</p>
                    <a
                      href={ad.clickThroughUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-600 hover:underline break-all"
                    >
                      {ad.clickThroughUrl}
                      <ExternalLink className="h-3 w-3 flex-shrink-0" />
                    </a>
                  </div>
                )}

                {ad.videoUrl && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground mb-0.5">Video URL</p>
                    <a
                      href={ad.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-600 hover:underline break-all"
                    >
                      {ad.videoUrl}
                      <ExternalLink className="h-3 w-3 flex-shrink-0" />
                    </a>
                  </div>
                )}

                {ad.targetKeywords && ad.targetKeywords.length > 0 && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground mb-0.5">Keywords ({ad.targetKeywords.length})</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ad.targetKeywords.slice(0, 10).map((keyword, index) => (
                        <Badge key={index} variant="outline" className="text-xs py-0">
                          {keyword}
                        </Badge>
                      ))}
                      {ad.targetKeywords.length > 10 && (
                        <Badge variant="outline" className="text-xs py-0">
                          +{ad.targetKeywords.length - 10} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
              </div>

              {/* Variations Carousel - Show for ads with multiple variations */}
              {ad.variations && ad.variations.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Ad Variations ({ad.variations.length})</h3>
                  <VariationsCarousel
                    variations={ad.variations}
                    isTextAd={ad.adType === 'text'}
                    isImageAd={ad.adType === 'image'}
                    currentIndex={currentVariationIndex}
                    onIndexChange={setCurrentVariationIndex}
                  />
                </div>
              )}
            </div>

            {/* Right Column: Performance Charts + Media */}
            <div className="space-y-3">
              {/* Performance Charts - Smaller */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Performance</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <AdImpressionsChart
                    impressionsLowerBound={ad.impressionsLowerBound}
                    impressionsUpperBound={ad.impressionsUpperBound}
                  />
                  <AdRegionsChart regions={ad.regions} />
                </div>
              </div>

              {/* Media Section */}
              {hasMedia && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Media</h3>
                {isVideo ? (
                  <div className="relative w-full">
                    <div className="relative w-full h-[280px] md:h-[320px] bg-muted rounded-lg overflow-hidden group">
                    {ad.videoUrl && isYouTubeUrl(ad.videoUrl) ? (
                      (() => {
                        const videoId = extractYouTubeVideoId(ad.videoUrl!);
                        if (videoId && !mediaError) {
                          const embedUrl = generateYouTubeEmbedUrl(videoId);
                          return (
                            <iframe
                              src={embedUrl}
                              title={ad.title}
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          );
                        } else {
                          return (
                            <div className="flex items-center justify-center h-full">
                              <p className="text-sm text-muted-foreground">Video not available</p>
                            </div>
                          );
                        }
                      })()
                    ) : !mediaError && (ad.imageUrl || fallbackImageUrl || ad.variations?.some(v => v.imageUrl || v.logoUri)) ? (
                      (() => {
                        // For video ads without video, show image instead
                        // Use image from current variation if available
                        const currentVariation = ad.variations?.[currentVariationIndex];
                        const variationImageUrl = currentVariation?.imageUrl || currentVariation?.logoUri;
                        const originalImageUrl = variationImageUrl || ad.imageUrl || fallbackImageUrl;

                        // Apply proxy for display if needed (only for text/image ads)
                        let displayImageUrl = originalImageUrl;
                        if ((ad.adType === 'text' || ad.adType === 'image') && originalImageUrl && !originalImageUrl.startsWith('/api/proxy-image')) {
                          // Only proxy if not already proxied (for backward compatibility) and needs it
                          if (shouldProxyUrl(originalImageUrl)) {
                            displayImageUrl = generateProxyUrl(originalImageUrl);
                          }
                        }

                        return (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={displayImageUrl}
                              alt={ad.title}
                              className="w-full h-full object-contain"
                              crossOrigin="anonymous"
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={() => {
                                console.warn('Image failed to load in video section:', {
                                  displayUrl: displayImageUrl,
                                  originalUrl: originalImageUrl,
                                  adType: ad.adType,
                                  wasProxied: shouldProxyUrl(originalImageUrl || '')
                                });
                                setMediaError(true);
                              }}
                            />

                            {/* Navigation Controls - Only show if there are multiple variations */}
                            {ad.variations && ad.variations.length > 1 && (
                              <>
                                {/* Previous Button */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm hover:bg-background/90 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => {
                                    setCurrentVariationIndex(prev =>
                                      prev === 0 ? ad.variations!.length - 1 : prev - 1
                                    );
                                  }}
                                >
                                  <ChevronLeft className="h-4 w-4" />
                                </Button>

                                {/* Next Button */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm hover:bg-background/90 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => {
                                    setCurrentVariationIndex(prev =>
                                      prev === ad.variations!.length - 1 ? 0 : prev + 1
                                    );
                                  }}
                                >
                                  <ChevronRight className="h-4 w-4" />
                                </Button>

                                {/* Variation Indicator */}
                                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium">
                                  {currentVariationIndex + 1} / {ad.variations.length}
                                </div>
                              </>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-sm text-muted-foreground">{isVideo ? 'Video not available' : 'Image not available'}</p>
                      </div>
                    )}
                    </div>

                    {/* Variation Indicators Dots for video ads with image fallback */}
                    {!ad.videoUrl && ad.variations && ad.variations.length > 1 && (
                      <div className="flex justify-center gap-1 mt-2">
                        {ad.variations.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => setCurrentVariationIndex(index)}
                            className={`h-1.5 rounded-full transition-all ${
                              index === currentVariationIndex
                                ? 'w-6 bg-primary'
                                : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                            }`}
                            aria-label={`Go to variation ${index + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative w-full">
                    <div className="relative w-full h-[280px] md:h-[320px] bg-muted rounded-lg overflow-hidden group">
                      {!mediaError ? (
                        (() => {
                          // Determine the image URL to display
                          // Use image from current variation if available
                          const currentVariation = ad.variations?.[currentVariationIndex];
                          const variationImageUrl = currentVariation?.imageUrl || currentVariation?.logoUri;
                          const originalImageUrl = variationImageUrl || ad.imageUrl || fallbackImageUrl;

                          // Apply proxy for display if needed
                          let displayImageUrl = originalImageUrl;
                          if ((ad.adType === 'text' || ad.adType === 'image') && originalImageUrl && !originalImageUrl.startsWith('/api/proxy-image')) {
                            // Only proxy if not already proxied (for backward compatibility) and needs it
                            if (shouldProxyUrl(originalImageUrl)) {
                              displayImageUrl = generateProxyUrl(originalImageUrl);
                            }
                          }

                          return (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={displayImageUrl}
                                alt={ad.title}
                                className="w-full h-full object-contain"
                                crossOrigin="anonymous"
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                onError={() => {
                                  console.warn('Image failed to load in dialog:', {
                                    displayUrl: displayImageUrl,
                                    originalUrl: originalImageUrl,
                                    adType: ad.adType,
                                    wasProxied: shouldProxyUrl(originalImageUrl || '')
                                  });
                                  setMediaError(true);
                                }}
                              />

                              {/* Navigation Controls - Only show if there are multiple variations */}
                              {ad.variations && ad.variations.length > 1 && (
                                <>
                                  {/* Previous Button */}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm hover:bg-background/90 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => {
                                      setCurrentVariationIndex(prev =>
                                        prev === 0 ? ad.variations!.length - 1 : prev - 1
                                      );
                                    }}
                                  >
                                    <ChevronLeft className="h-4 w-4" />
                                  </Button>

                                  {/* Next Button */}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm hover:bg-background/90 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => {
                                      setCurrentVariationIndex(prev =>
                                        prev === ad.variations!.length - 1 ? 0 : prev + 1
                                      );
                                    }}
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                  </Button>

                                  {/* Variation Indicator */}
                                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium">
                                    {currentVariationIndex + 1} / {ad.variations.length}
                                  </div>
                                </>
                              )}
                            </>
                          );
                        })()
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-sm text-muted-foreground">Image not available</p>
                        </div>
                      )}
                    </div>

                    {/* Variation Indicators Dots */}
                    {ad.variations && ad.variations.length > 1 && (
                      <div className="flex justify-center gap-1 mt-2">
                        {ad.variations.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => setCurrentVariationIndex(index)}
                            className={`h-1.5 rounded-full transition-all ${
                              index === currentVariationIndex
                                ? 'w-6 bg-primary'
                                : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                            }`}
                            aria-label={`Go to variation ${index + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* AI Analysis Section - Full Width */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">AI Analysis</h3>
              <div className="flex gap-2">
                {/* Analyze Ad Button - Main analysis based on ad type (image and text only) */}
                {((ad.adType === 'image' && ad.imageUrl) ||
                  (ad.adType === 'text')) && (
                  <Button
                    size="sm"
                    onClick={() => analyzeAd()}
                    disabled={imageAnalysisLoading || textAnalysisLoading}
                  >
                    {imageAnalysisLoading || textAnalysisLoading ? "Analyzing..." : "Analyze Ad"}
                  </Button>
                )}
                {/* Analyze Landing Page Button - Separate button for landing page */}
                {ad.clickThroughUrl && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => analyzeLandingPage(ad)}
                    disabled={landingPageLoading}
                  >
                    {landingPageLoading ? "Analyzing..." : "Analyze Landing Page"}
                  </Button>
                )}
              </div>
            </div>
            <AdAnalysisCard
              imageAnalysis={imageAnalysis}
              imageLoading={imageAnalysisLoading}
              imageError={imageAnalysisError}
              textAnalysis={textAnalysis}
              textLoading={textAnalysisLoading}
              textError={textAnalysisError}
              landingPageAnalysis={landingPageAnalysis}
              landingPageLoading={landingPageLoading}
              landingPageError={landingPageError}
              onAnalyzeLandingPage={() => analyzeLandingPage(ad)}
              landingPageUrl={ad.clickThroughUrl}
              adType={ad.adType}
              autoFetchLoading={autoFetchLoading}
            />
          </div>
        </div>

        <DialogFooter className="pt-4 border-t mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
