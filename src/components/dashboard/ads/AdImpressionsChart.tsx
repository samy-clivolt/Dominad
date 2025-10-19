"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface AdImpressionsChartProps {
  impressionsLowerBound?: number;
  impressionsUpperBound?: number;
}

export function AdImpressionsChart({
  impressionsLowerBound,
  impressionsUpperBound,
}: AdImpressionsChartProps) {
  if (!impressionsLowerBound && !impressionsUpperBound) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Impressions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No impression data available</p>
        </CardContent>
      </Card>
    );
  }

  const lowerBound = impressionsLowerBound || 0;
  const upperBound = impressionsUpperBound || lowerBound;
  const average = (lowerBound + upperBound) / 2;

  // Calculate a relative progress percentage (assuming max is 100k for visualization)
  const maxImpressions = 100000;
  const progressValue = Math.min((average / maxImpressions) * 100, 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Impressions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Range</span>
            <span className="font-semibold">
              {lowerBound.toLocaleString()} - {upperBound.toLocaleString()}
            </span>
          </div>
          <Progress value={progressValue} className="h-2" />
        </div>
        {lowerBound !== upperBound && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Average</span>
            <span className="font-medium">{Math.round(average).toLocaleString()}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
