'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdInsight } from '@/lib/dashboard/types';
import { calculateMetricTrend } from '@/lib/dashboard/utils';
import { TrendingUp, TrendingDown, Minus, Calendar, MessageSquare, DollarSign, Target } from 'lucide-react';

interface InsightsDashboardProps {
  insights: AdInsight[];
}

export function InsightsDashboard({ insights }: InsightsDashboardProps) {
  // Group insights by category
  const frequencyInsights = insights.filter((i) => i.category === 'frequency');
  const messagingInsights = insights.filter((i) => i.category === 'messaging');
  const budgetInsights = insights.filter((i) => i.category === 'budget');
  const strategyInsights = insights.filter((i) => i.category === 'strategy');

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      case 'stable':
        return <Minus className="h-4 w-4 text-gray-600" />;
      default:
        return null;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      case 'stable':
        return 'text-gray-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatValue = (insight: AdInsight) => {
    // Format currency values
    if (insight.metricName.toLowerCase().includes('spend') || insight.metricName.toLowerCase().includes('budget')) {
      return `$${insight.value.toLocaleString()}`;
    }

    // Format percentage values
    if (insight.metricName.toLowerCase().includes('percentage') || insight.metricName.toLowerCase().includes('rate')) {
      return `${insight.value}%`;
    }

    // Format decimal values
    if (insight.value % 1 !== 0) {
      return insight.value.toFixed(1);
    }

    return insight.value.toString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Insights & Trends</CardTitle>
        <CardDescription>Key performance indicators and strategic patterns</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Publishing Frequency Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Publishing Frequency</h3>
          </div>
          {frequencyInsights.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Metric</TableHead>
                  <TableHead className="text-right">Current</TableHead>
                  <TableHead className="text-right">Previous</TableHead>
                  <TableHead className="text-right">Trend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {frequencyInsights.map((insight) => (
                  <TableRow key={insight.id}>
                    <TableCell className="font-medium">{insight.metricName}</TableCell>
                    <TableCell className="text-right">{formatValue(insight)}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatValue({ ...insight, value: insight.previousValue })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className={`flex items-center justify-end gap-1 ${getTrendColor(insight.trend)}`}>
                        {getTrendIcon(insight.trend)}
                        <span className="text-sm font-medium">
                          {calculateMetricTrend(insight.value, insight.previousValue).percentage}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">No frequency data available</p>
          )}
        </div>

        <Separator />

        {/* Message Types Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Message Types & Content</h3>
          </div>
          {messagingInsights.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {messagingInsights.map((insight) => {
                const trendData = calculateMetricTrend(insight.value, insight.previousValue);
                return (
                  <div key={insight.id} className="p-4 rounded-lg border bg-card">
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-sm font-medium">{insight.metricName}</p>
                      <div className={`flex items-center gap-1 ${getTrendColor(insight.trend)}`}>
                        {getTrendIcon(insight.trend)}
                      </div>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold">{formatValue(insight)}</span>
                      <span className={`text-sm font-medium ${getTrendColor(insight.trend)}`}>
                        {trendData.direction === 'up' ? '+' : trendData.direction === 'down' ? '-' : ''}
                        {trendData.percentage}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">vs. previous period</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No messaging data available</p>
          )}
        </div>

        <Separator />

        {/* Budget Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Budget Estimates</h3>
          </div>
          {budgetInsights.length > 0 ? (
            <div className="space-y-3">
              {budgetInsights.map((insight) => {
                const trendData = calculateMetricTrend(insight.value, insight.previousValue);
                return (
                  <div key={insight.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
                    <div>
                      <p className="text-sm font-medium mb-1">{insight.metricName}</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold">{formatValue(insight)}</span>
                        <Badge variant="outline" className={getTrendColor(insight.trend)}>
                          {trendData.direction === 'up' ? '↑' : trendData.direction === 'down' ? '↓' : '→'}{' '}
                          {trendData.percentage}%
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Previous</p>
                      <p className="text-sm font-medium text-muted-foreground">
                        {formatValue({ ...insight, value: insight.previousValue })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No budget data available</p>
          )}
        </div>

        <Separator />

        {/* Strategy Evolution Section */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Strategy Evolution</h3>
          </div>
          {strategyInsights.length > 0 ? (
            <div className="space-y-3">
              {strategyInsights.map((insight) => {
                const trendData = calculateMetricTrend(insight.value, insight.previousValue);
                const isSignificantChange = trendData.percentage > 10;

                return (
                  <div key={insight.id} className="p-4 rounded-lg border bg-card">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-medium mb-1">{insight.metricName}</p>
                        <div className="flex items-center gap-3">
                          <Badge variant={isSignificantChange ? 'default' : 'secondary'}>
                            {formatValue(insight)}
                          </Badge>
                          <div className={`flex items-center gap-1 text-sm ${getTrendColor(insight.trend)}`}>
                            {getTrendIcon(insight.trend)}
                            <span>
                              {trendData.direction === 'up' ? '+' : trendData.direction === 'down' ? '-' : ''}
                              {trendData.percentage}% change
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Period: {insight.period.replace(/-/g, ' ')}
                    </p>
                  </div>
                );
              })}

              {/* Strategy summary text */}
              <div className="p-4 rounded-lg bg-muted">
                <p className="text-sm">
                  <strong>Strategy Summary:</strong> Analysis shows{' '}
                  {strategyInsights.filter((i) => i.trend === 'up').length > strategyInsights.length / 2
                    ? 'increased activity and strategic expansion'
                    : strategyInsights.filter((i) => i.trend === 'down').length > strategyInsights.length / 2
                    ? 'reduced activity or strategic pivot'
                    : 'stable strategic approach'}{' '}
                  over the analyzed period. Key shifts include platform diversification and content strategy adjustments.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No strategy data available</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
