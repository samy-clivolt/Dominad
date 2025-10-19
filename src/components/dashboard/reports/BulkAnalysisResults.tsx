import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { TrendingUp, Users, Target, Lightbulb, BarChart3, Globe } from 'lucide-react';
import type { BulkAnalysisResult } from '@/lib/dashboard/types';

interface BulkAnalysisResultsProps {
  results: BulkAnalysisResult;
}

export function BulkAnalysisResults({ results }: BulkAnalysisResultsProps) {
  const getFrequencyProgress = (frequency: number) => {
    // Normalize frequency to 0-100 scale (assuming max frequency is 20)
    const maxFrequency = 20;
    return Math.min((frequency / maxFrequency) * 100, 100);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h3 className="text-2xl font-bold">Bulk Analysis Results</h3>
      </div>

      <Separator />

      {/* Metrics Summary */}
      {results.metrics && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {results.metrics.totalAdsAnalyzed && (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BarChart3 className="h-4 w-4" />
                    <span className="text-sm">Total Ads Analyzed</span>
                  </div>
                  <p className="text-3xl font-bold">{results.metrics.totalAdsAnalyzed}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {results.metrics.dateRange && (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-sm">Date Range</span>
                  </div>
                  <p className="text-lg font-semibold">{results.metrics.dateRange}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {results.metrics.regionsAnalyzed && results.metrics.regionsAnalyzed.length > 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Globe className="h-4 w-4" />
                    <span className="text-sm">Regions</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {results.metrics.regionsAnalyzed.map((region, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {region}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Key Insights - Display at top */}
      {results.keyInsights && results.keyInsights.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {results.keyInsights.map((insight, index) => (
                <li key={index} className="flex items-start gap-3 p-3 rounded-lg bg-background">
                  <Lightbulb className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-sm flex-1 font-medium">{insight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Patterns Section */}
      {results.patterns && results.patterns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Patterns Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.patterns.map((pattern, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="pt-6 space-y-4">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-base">{pattern.name}</h4>
                      <p className="text-sm text-muted-foreground">{pattern.description}</p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Frequency</span>
                        <Badge variant="outline">{pattern.frequency}</Badge>
                      </div>
                      <Progress value={getFrequencyProgress(pattern.frequency)} className="h-2" />
                    </div>

                    {/* Examples Accordion */}
                    {pattern.examples && pattern.examples.length > 0 && (
                      <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="examples">
                          <AccordionTrigger className="text-sm py-2">
                            View Examples ({pattern.examples.length})
                          </AccordionTrigger>
                          <AccordionContent>
                            <ul className="space-y-2 mt-2">
                              {pattern.examples.map((example, exIndex) => (
                                <li key={exIndex} className="text-sm text-muted-foreground">
                                  <span className="text-primary mr-2">•</span>
                                  {example}
                                </li>
                              ))}
                            </ul>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Themes Section */}
      {results.themes && results.themes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Themes Identified
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.themes.map((theme, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-base flex-1">{theme.name}</h4>
                      <Badge variant="secondary" className="flex-shrink-0">
                        {theme.adsCount} ads
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{theme.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Strategy Evolution Section */}
      {results.strategyEvolution && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Strategy Evolution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{results.strategyEvolution.description}</p>

            {results.strategyEvolution.timeline && results.strategyEvolution.timeline.length > 0 && (
              <div className="space-y-4 mt-4">
                {results.strategyEvolution.timeline.map((period, index) => (
                  <div key={index} className="relative pl-6 pb-4 border-l-2 border-primary/30 last:pb-0">
                    <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-primary border-2 border-background" />
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm">{period.period}</h4>
                      <ul className="space-y-1">
                        {period.changes.map((change, changeIndex) => (
                          <li key={changeIndex} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-primary mt-1">•</span>
                            <span className="flex-1">{change}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recommendations Section */}
      {results.recommendations && results.recommendations.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {results.recommendations.map((recommendation, index) => (
                <li key={index} className="flex items-start gap-3 p-3 rounded-lg bg-background">
                  <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs flex-shrink-0">
                    {index + 1}
                  </div>
                  <span className="text-sm flex-1">{recommendation}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
