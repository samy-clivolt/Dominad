"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdRegionsChartProps {
  regions?: string[];
}

export function AdRegionsChart({ regions }: AdRegionsChartProps) {
  if (!regions || regions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Regions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No region data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">
          Regions ({regions.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {regions.map((region) => (
            <Badge key={region} variant="outline">
              {region}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
