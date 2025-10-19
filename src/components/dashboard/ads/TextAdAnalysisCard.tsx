"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import type { TextAdAnalysisResult } from "@/lib/dashboard/types";
import {
  FileText,
  Target,
  Heart,
  TrendingUp,
  Lightbulb,
  AlertCircle,
  MessageSquare,
  Award,
  Key,
  Zap,
} from "lucide-react";

interface TextAdAnalysisCardProps {
  analysis: TextAdAnalysisResult | null;
  loading: boolean;
  error?: string | null;
}

export function TextAdAnalysisCard({
  analysis,
  loading,
  error,
}: TextAdAnalysisCardProps) {
  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4" />
            Text Ad Analysis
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
            <FileText className="h-4 w-4" />
            Text Ad Analysis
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
          <FileText className="h-4 w-4 text-primary" />
          Text Ad Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-2">
        <Accordion type="single" collapsible className="w-full" defaultValue="copy">
          {/* Copy Analysis */}
          <AccordionItem value="copy">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <MessageSquare className="h-3.5 w-3.5" />
                Copy Analysis
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium">Headline Effectiveness</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{analysis.headline_analysis}</p>
                </div>

                <Separator className="my-2" />

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium">Description Analysis</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{analysis.description_analysis}</p>
                </div>

                {analysis.call_to_action && (
                  <>
                    <Separator className="my-2" />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Zap className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs font-medium">Call to Action</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{analysis.call_to_action}</p>
                    </div>
                  </>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Value Propositions & Pain Points */}
          <AccordionItem value="value">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Lightbulb className="h-3.5 w-3.5" />
                Value & Pain Points
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="space-y-3">
                {analysis.value_propositions && analysis.value_propositions.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Award className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs font-medium">Value Propositions</span>
                    </div>
                    <div className="space-y-1">
                      {analysis.value_propositions.map((value, index) => (
                        <div key={index} className="flex items-start gap-2">
                          <span className="text-xs text-muted-foreground mt-0.5">•</span>
                          <span className="text-sm text-muted-foreground">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.pain_points && analysis.pain_points.length > 0 && (
                  <>
                    {analysis.value_propositions && analysis.value_propositions.length > 0 && (
                      <Separator className="my-2" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs font-medium">Pain Points Addressed</span>
                      </div>
                      <div className="space-y-1">
                        {analysis.pain_points.map((pain, index) => (
                          <div key={index} className="flex items-start gap-2">
                            <span className="text-xs text-muted-foreground mt-0.5">•</span>
                            <span className="text-sm text-muted-foreground">{pain}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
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

                <Separator className="my-2" />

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

          {/* Competitive Advantages */}
          {analysis.competitive_advantages && analysis.competitive_advantages.length > 0 && (
            <AccordionItem value="competitive">
              <AccordionTrigger className="hover:no-underline py-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Award className="h-3.5 w-3.5" />
                  Competitive Advantages
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {analysis.competitive_advantages.map((advantage, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {advantage}
                    </Badge>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Marketing Insights */}
          <AccordionItem value="insights">
            <AccordionTrigger className="hover:no-underline py-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <TrendingUp className="h-3.5 w-3.5" />
                Marketing Insights
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
              <div className="text-sm text-muted-foreground">
                <p>{analysis.marketing_insights}</p>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Keywords */}
          {analysis.keywords_used && analysis.keywords_used.length > 0 && (
            <AccordionItem value="keywords">
              <AccordionTrigger className="hover:no-underline py-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Key className="h-3.5 w-3.5" />
                  Keywords ({analysis.keywords_used.length})
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2">
                <div className="flex flex-wrap gap-1">
                  {analysis.keywords_used.map((keyword, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </CardContent>
    </Card>
  );
}