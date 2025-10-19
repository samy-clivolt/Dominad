"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import type { ImageAdAnalysisResult } from "@/lib/dashboard/types";
import {
  Image as ImageIcon,
  Type,
  Palette,
  Target,
  Heart,
  TrendingUp,
  Eye,
  Sparkles,
  AlertCircle,
} from "lucide-react";

interface ImageAdAnalysisCardProps {
  analysis: ImageAdAnalysisResult | null;
  loading: boolean;
  error?: string | null;
}

export function ImageAdAnalysisCard({
  analysis,
  loading,
  error,
}: ImageAdAnalysisCardProps) {
  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ImageIcon className="h-4 w-4" />
            Image Ad Analysis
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

  if (error) {
    return (
      <Card className="w-full border-destructive">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-destructive">
            <ImageIcon className="h-4 w-4" />
            Image Ad Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-2">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) {
    return null;
  }

  return (
    <Card className="w-full">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <ImageIcon className="h-4 w-4 text-primary" />
          Image Ad Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-2">
        <Accordion type="single" collapsible className="w-full" defaultValue="visual">
          {/* Visual Description */}
          <AccordionItem value="visual">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Eye className="h-3.5 w-3.5" />
                Visual Elements
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="text-sm text-muted-foreground space-y-2">
                <p>{analysis.visual_description}</p>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Extracted Text */}
          {analysis.text_extracted && analysis.text_extracted.length > 0 && (
            <AccordionItem value="text">
              <AccordionTrigger className="hover:no-underline py-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Type className="h-3.5 w-3.5" />
                  Text Content ({analysis.text_extracted.length} elements)
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2">
                <div className="space-y-1.5">
                  {analysis.text_extracted.map((text, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <span className="text-xs text-muted-foreground mt-0.5">•</span>
                      <span className="text-sm text-muted-foreground">{text}</span>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Brand Elements */}
          {analysis.brand_elements && analysis.brand_elements.length > 0 && (
            <AccordionItem value="brand">
              <AccordionTrigger className="hover:no-underline py-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Palette className="h-3.5 w-3.5" />
                  Brand Elements
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {analysis.brand_elements.map((element, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {element}
                    </Badge>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Marketing Analysis */}
          <AccordionItem value="marketing">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <TrendingUp className="h-3.5 w-3.5" />
                Marketing Strategy
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">{analysis.marketing_analysis}</p>
                </div>

                {analysis.call_to_action && (
                  <div className="pt-2 border-t">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium">Call to Action:</span>
                    </div>
                    <Badge variant="default" className="text-xs">
                      {analysis.call_to_action}
                    </Badge>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Target Audience & Tone */}
          <AccordionItem value="audience">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Target className="h-3.5 w-3.5" />
                Audience & Tone
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium">Target Audience</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{analysis.target_audience}</p>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Heart className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs font-medium">Emotional Tone</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{analysis.emotional_tone}</p>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Competitive Insights */}
          <AccordionItem value="competitive">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="h-3.5 w-3.5" />
                Competitive Insights
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="text-sm text-muted-foreground">
                <p>{analysis.competitive_insights}</p>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}