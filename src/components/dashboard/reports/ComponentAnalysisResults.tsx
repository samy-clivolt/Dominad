import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Lightbulb, Target, AlertCircle, BarChart3, Sparkles } from 'lucide-react';
import type { ComponentAnalysisResult } from '@/lib/dashboard/types';

interface ComponentAnalysisResultsProps {
  results: ComponentAnalysisResult;
}

export function ComponentAnalysisResults({ results }: ComponentAnalysisResultsProps) {
  const getStrengthVariant = (strength: string): 'default' | 'secondary' | 'outline' => {
    switch (strength?.toLowerCase()) {
      case 'high':
        return 'default'; // Primary color
      case 'medium':
        return 'secondary'; // Secondary color
      case 'low':
        return 'outline'; // Outline variant
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Aspect and Metrics */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h3 className="text-2xl font-bold">Component Analysis</h3>
          <Badge variant="default" className="text-base capitalize">
            {results.aspect}
          </Badge>
        </div>

        {/* Metrics Summary */}
        {results.metrics && (
          <div className="flex items-center gap-4 text-sm">
            {results.metrics.totalAdsAnalyzed && (
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold">{results.metrics.totalAdsAnalyzed}</span>
                <span className="text-muted-foreground">ads analyzed</span>
              </div>
            )}
            {results.metrics.averageEffectiveness && (
              <Badge variant="secondary">{results.metrics.averageEffectiveness} effectiveness</Badge>
            )}
          </div>
        )}
      </div>

      <Separator />

      {/* Aspect Insights Section */}
      {results.aspectInsights && results.aspectInsights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {results.aspectInsights.map((item, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="text-sm leading-relaxed">{item.insight}</p>
                      </div>
                      <Badge variant={getStrengthVariant(item.strength)} className="flex-shrink-0">
                        {item.strength}
                      </Badge>
                    </div>
                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold">Relevance:</span> {item.relevance}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Best Examples Section */}
      {results.bestExamples && results.bestExamples.length > 0 && (
        <Card className="border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Best Examples
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.bestExamples.map((example, index) => (
                <Card key={index} className="border-2 bg-background">
                  <CardContent className="pt-6 space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-base flex-1">{example.adTitle}</h4>
                        <Badge variant="outline" className="text-xs flex-shrink-0">
                          {example.adId.substring(0, 8)}...
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground mb-1">Example:</p>
                          <p className="text-sm italic">{example.example}</p>
                        </div>
                        <div className="pt-2 border-t">
                          <p className="text-xs font-semibold text-muted-foreground mb-1">Why it works:</p>
                          <p className="text-sm text-green-700 dark:text-green-400">{example.whyItWorks}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weaknesses Section */}
      {results.weaknesses && results.weaknesses.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Areas for Improvement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {results.weaknesses.map((weakness, index) => (
                <Card key={index} className="border-2 bg-background">
                  <CardContent className="pt-6 space-y-3">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-base text-amber-700 dark:text-amber-500">
                        {weakness.issue}
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground mb-1">Impact:</p>
                          <p className="text-muted-foreground">{weakness.impact}</p>
                        </div>
                        <div className="pt-2 border-t">
                          <p className="text-xs font-semibold text-muted-foreground mb-1">Suggestion:</p>
                          <p className="text-primary">{weakness.suggestion}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations Section */}
      {results.recommendations && results.recommendations.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Actionable Recommendations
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
