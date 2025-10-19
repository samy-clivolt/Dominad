"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { LandingPageAnalysisResult, ImageAdAnalysisResult, TextAdAnalysisResult } from "@/lib/dashboard/types";
import { LandingPageAnalysisCard } from "./LandingPageAnalysisCard";
import { ImageAdAnalysisCard } from "./ImageAdAnalysisCard";
import { TextAdAnalysisCard } from "./TextAdAnalysisCard";
import {
  Sparkles,
  Globe,
} from "lucide-react";

interface AdAnalysisCardProps {
  imageAnalysis?: ImageAdAnalysisResult | null;
  imageLoading?: boolean;
  imageError?: string | null;
  textAnalysis?: TextAdAnalysisResult | null;
  textLoading?: boolean;
  textError?: string | null;
  landingPageAnalysis?: LandingPageAnalysisResult | null;
  landingPageLoading?: boolean;
  landingPageError?: string | null;
  onAnalyzeLandingPage?: () => void;
  landingPageUrl?: string;
  adType?: string; // 'image' | 'text'
  autoFetchLoading?: boolean;
}

export function AdAnalysisCard({
  imageAnalysis,
  imageLoading,
  imageError,
  textAnalysis,
  textLoading,
  textError,
  landingPageAnalysis,
  landingPageLoading,
  landingPageError,
  onAnalyzeLandingPage,
  landingPageUrl,
  adType,
  autoFetchLoading,
}: AdAnalysisCardProps) {
  // Show loading if any analysis is loading or auto-fetching
  const loading = imageLoading || textLoading || autoFetchLoading;

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4" />
            AI Marketing Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 p-3 pt-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Render based on ad type
  if (adType === 'image') {
    return (
      <>
        <ImageAdAnalysisCard
          analysis={imageAnalysis || null}
          loading={imageLoading || false}
          error={imageError}
        />
        {landingPageUrl && (
          <div className="mt-3 space-y-2">
            <h3 className="text-xs font-semibold flex items-center gap-2">
              <Globe className="h-4 w-4 text-green-500" />
              Landing Page Analysis
            </h3>
            {landingPageLoading && (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            )}
            {landingPageError && (
              <div className="p-2 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-xs text-destructive">{landingPageError}</p>
                {onAnalyzeLandingPage && (
                  <Button
                    onClick={onAnalyzeLandingPage}
                    variant="outline"
                    size="sm"
                    className="mt-2 h-7 text-xs"
                  >
                    Retry Analysis
                  </Button>
                )}
              </div>
            )}
            {!landingPageLoading && !landingPageError && !landingPageAnalysis && onAnalyzeLandingPage && (
              <Button
                onClick={onAnalyzeLandingPage}
                variant="outline"
                size="sm"
                className="w-full h-7 text-xs"
              >
                <Globe className="h-3 w-3 mr-2" />
                Analyze Landing Page
              </Button>
            )}
            {!landingPageLoading && landingPageAnalysis && (
              <div className="mt-2">
                <LandingPageAnalysisCard analysis={landingPageAnalysis} />
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  if (adType === 'text') {
    return (
      <>
        <TextAdAnalysisCard
          analysis={textAnalysis || null}
          loading={textLoading || false}
          error={textError}
        />
        {landingPageUrl && (
          <div className="mt-3 space-y-2">
            <h3 className="text-xs font-semibold flex items-center gap-2">
              <Globe className="h-4 w-4 text-green-500" />
              Landing Page Analysis
            </h3>
            {landingPageLoading && (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            )}
            {landingPageError && (
              <div className="p-2 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-xs text-destructive">{landingPageError}</p>
                {onAnalyzeLandingPage && (
                  <Button
                    onClick={onAnalyzeLandingPage}
                    variant="outline"
                    size="sm"
                    className="mt-2 h-7 text-xs"
                  >
                    Retry Analysis
                  </Button>
                )}
              </div>
            )}
            {!landingPageLoading && !landingPageError && !landingPageAnalysis && onAnalyzeLandingPage && (
              <Button
                onClick={onAnalyzeLandingPage}
                variant="outline"
                size="sm"
                className="w-full h-7 text-xs"
              >
                <Globe className="h-3 w-3 mr-2" />
                Analyze Landing Page
              </Button>
            )}
            {!landingPageLoading && landingPageAnalysis && (
              <div className="mt-2">
                <LandingPageAnalysisCard analysis={landingPageAnalysis} />
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  // No analysis available
  return null;
}
