'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Competitor,
  AnalysisTask,
  AnalysisType,
  ComponentAnalysisAspect,
  AdFilterOptions,
  AnalysisRequest,
  Report,
} from '@/lib/dashboard/types';
import { TaskStatusItem } from './TaskStatusItem';
import { BulkAnalysisForm } from './BulkAnalysisForm';
import { ComponentAnalysisForm } from './ComponentAnalysisForm';
import { LandingPageAnalysisForm } from './LandingPageAnalysisForm';
import { Sparkles, Loader2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { formatRelativeDate } from '@/lib/dashboard/utils';
import { logger } from '@/lib/logger';

interface AdAnalysisPanelProps {
  competitor: Competitor;
  tasks: AnalysisTask[];
  onTasksUpdate?: (tasks: AnalysisTask[]) => void;
}

export function AdAnalysisPanel({ competitor, tasks, onTasksUpdate }: AdAnalysisPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [analysisType, setAnalysisType] = useState<AnalysisType>('bulk-ads');
  const [filters, setFilters] = useState<AdFilterOptions>({});
  const [aspect, setAspect] = useState<ComponentAnalysisAspect>('hook');
  const [adIds, setAdIds] = useState<string[]>([]);
  const [landingPageUrl, setLandingPageUrl] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [reports, setReports] = useState<Report[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [localTasks, setLocalTasks] = useState<AnalysisTask[]>(tasks);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sync local tasks with props
  useEffect(() => {
    setLocalTasks(tasks);
  }, [tasks]);

  // Refresh reports function
  const refreshReports = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        competitorId: competitor.id,
        limit: '5',
        orderBy: 'date',
        orderDirection: 'desc',
      });

      const response = await fetch(`/api/reports?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        // Filter to last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentReports = data.reports.filter((report: Report) => {
          const reportDate = new Date(report.date);
          return reportDate >= thirtyDaysAgo;
        });

        setReports(recentReports);
        logger.info('[AdAnalysisPanel] Refreshed reports', {
          competitorId: competitor.id,
          count: recentReports.length,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('[AdAnalysisPanel] Error refreshing reports', {
        error,
        errorMessage,
      });
    }
  }, [competitor.id]);

  // Fetch reports for this competitor on mount
  useEffect(() => {
    async function fetchReports() {
      setLoadingReports(true);
      try {
        await refreshReports();
      } finally {
        setLoadingReports(false);
      }
    }

    fetchReports();
  }, [refreshReports]);

  // Poll task status for running tasks
  const pollTaskStatus = useCallback(async (taskId: string) => {
    try {
      const response = await fetch(`/api/analysis-tasks/${taskId}`);
      const data = await response.json();

      if (!data.success) {
        const errorMessage = data.error || 'Failed to fetch task status';
        logger.error('[AdAnalysisPanel] Failed to fetch task status', {
          taskId,
          error: new Error(errorMessage),
          errorMessage,
        });
        return null;
      }

      return data.task;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('[AdAnalysisPanel] Error polling task status', {
        taskId,
        error,
        errorMessage,
      });
      return null;
    }
  }, []);

  // Polling mechanism for active tasks
  useEffect(() => {
    // Find running or pending tasks
    const activeTasks = localTasks.filter(
      (task) => task.status === 'running' || task.status === 'pending'
    );

    // If we have active tasks, start polling
    if (activeTasks.length > 0) {
      logger.info('[AdAnalysisPanel] Starting polling for active tasks', {
        taskCount: activeTasks.length,
        taskIds: activeTasks.map((t) => t.id),
      });

      // Clear any existing interval
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }

      // Poll every 3 seconds
      pollingIntervalRef.current = setInterval(async () => {
        logger.debug('[AdAnalysisPanel] Polling tasks');

        for (const task of activeTasks) {
          const updatedTask = await pollTaskStatus(task.id);

          if (updatedTask) {
            // Update local task state
            setLocalTasks((prevTasks) =>
              prevTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t))
            );

            // Notify parent component
            if (onTasksUpdate) {
              onTasksUpdate(
                localTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t))
              );
            }

            // If task completed, refresh reports and show notification
            if (updatedTask.status === 'completed' && task.status !== 'completed') {
              logger.info('[AdAnalysisPanel] Task completed', {
                taskId: updatedTask.id,
              });

              toast.success('Analysis complete!', {
                description: 'View report in Reports page.',
              });

              // Refresh reports list
              await refreshReports();
            }

            // If task failed, show error notification
            if (updatedTask.status === 'failed' && task.status !== 'failed') {
              const errorMessage = updatedTask.errorMessage || 'Unknown error';
              logger.error('[AdAnalysisPanel] Task failed', {
                taskId: updatedTask.id,
                error: new Error(errorMessage),
                errorMessage,
              });

              toast.error('Analysis failed', {
                description: updatedTask.errorMessage || 'Unknown error',
              });
            }
          }
        }
      }, 3000); // Poll every 3 seconds
    } else {
      // No active tasks, clear polling
      if (pollingIntervalRef.current) {
        logger.info('[AdAnalysisPanel] No active tasks, stopping polling');
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }

    // Cleanup on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [localTasks, pollTaskStatus, refreshReports, onTasksUpdate]);

  // Filter tasks for display
  const recentTasks = localTasks
    .filter((task) => {
      // Show running tasks
      if (task.status === 'running') return true;

      // Show completed tasks from last 30 days
      if (task.status === 'completed' && task.endDate) {
        const taskDate = new Date(task.endDate);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return taskDate >= thirtyDaysAgo;
      }

      // Show failed tasks
      if (task.status === 'failed') return true;

      // Show pending tasks
      if (task.status === 'pending') return true;

      return false;
    })
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (analysisType === 'bulk-ads' && adIds.length === 0) {
      setError('Please select at least one ad for bulk analysis');
      toast.error('Please select at least one ad');
      return;
    }

    if (analysisType === 'component-specific' && adIds.length === 0) {
      setError('Please select at least one ad for component analysis');
      toast.error('Please select at least one ad');
      return;
    }

    if (analysisType === 'landing-page-full' && !landingPageUrl) {
      setError('Please select a landing page URL');
      toast.error('Please select a landing page');
      return;
    }

    if (analysisType === 'landing-page-full' && adIds.length === 0) {
      setError('No ads selected for the landing page');
      toast.error('No ads associated with the landing page');
      return;
    }

    try {
      setIsSubmitting(true);

      // Build the analysis request - always include adIds for all analysis types
      const request: AnalysisRequest = {
        competitorId: competitor.id,
        competitorName: competitor.name,
        analysisType,
        filters: analysisType === 'bulk-ads' ? filters : undefined,
        aspects: analysisType === 'component-specific' ? [aspect] : undefined,
        adIds, // Always include ad IDs for all analysis types
        landingPageUrl: analysisType === 'landing-page-full' ? landingPageUrl : undefined,
      };

      // Make API call to start analysis
      const response = await fetch('/api/analyze-ads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start analysis');
      }

      const data = await response.json();

      // Add new task to local tasks immediately
      if (data.task) {
        setLocalTasks((prevTasks) => [data.task, ...prevTasks]);

        // Notify parent component
        if (onTasksUpdate) {
          onTasksUpdate([data.task, ...localTasks]);
        }
      }

      // Show success message
      toast.success('Analysis started!', {
        description: 'Check Active Tasks for progress.',
      });

      // Close dialog and reset form
      setDialogOpen(false);
      resetForm();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start analysis';
      setError(errorMessage);
      toast.error('Failed to start analysis', {
        description: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setAnalysisType('bulk-ads');
    setFilters({});
    setAspect('hook');
    setAdIds([]);
    setLandingPageUrl('');
    setError('');
  };

  const isSubmitDisabled = () => {
    if (isSubmitting) return true;

    switch (analysisType) {
      case 'bulk-ads':
        return adIds.length === 0;
      case 'component-specific':
        return adIds.length === 0;
      case 'landing-page-full':
        return !landingPageUrl || adIds.length === 0;
      default:
        return false;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Control Panel</h3>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Sparkles className="h-4 w-4 mr-2" />
                New Analysis
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Start New Analysis</DialogTitle>
                  <DialogDescription>
                    Configure and trigger a new AI-powered analysis for {competitor.name}
                  </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="analysis-type">Analysis Type</Label>
                    <Select
                      value={analysisType}
                      onValueChange={(value) => setAnalysisType(value as AnalysisType)}
                    >
                      <SelectTrigger id="analysis-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bulk-ads">Bulk Analysis</SelectItem>
                        <SelectItem value="component-specific">Component Analysis</SelectItem>
                        <SelectItem value="landing-page-full">Landing Page Analysis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Conditional rendering based on analysis type */}
                  {analysisType === 'bulk-ads' && (
                    <BulkAnalysisForm
                      competitorId={competitor.id}
                      onFiltersChange={setFilters}
                      onAdSelectionChange={setAdIds}
                    />
                  )}

                  {analysisType === 'component-specific' && (
                    <ComponentAnalysisForm
                      competitorId={competitor.id}
                      onAspectChange={setAspect}
                      onAdSelectionChange={setAdIds}
                    />
                  )}

                  {analysisType === 'landing-page-full' && (
                    <LandingPageAnalysisForm
                      competitorId={competitor.id}
                      onLandingPageChange={setLandingPageUrl}
                      onAdSelectionChange={setAdIds}
                    />
                  )}

                  {error && (
                    <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                      {error}
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDialogOpen(false);
                      resetForm();
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitDisabled()}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Starting...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Start Analysis
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-sm text-muted-foreground">
          Monitor and trigger ad analysis tasks
        </p>
      </div>

      {/* Accordion Section */}
      <div className="max-h-[400px] overflow-y-auto">
        <Accordion type="single" collapsible defaultValue="active-tasks" className="w-full">
          <AccordionItem value="active-tasks">
            <AccordionTrigger>
              Active & Recent Tasks
              {(recentTasks.length + reports.length) > 0 && (
                <span className="ml-2 text-xs text-muted-foreground">
                  ({recentTasks.length + reports.length})
                </span>
              )}
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3">
                {/* Recent Tasks */}
                {recentTasks.length === 0 && reports.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No recent tasks or reports. Start a new analysis to begin.
                  </p>
                ) : (
                  <>
                    {recentTasks.map((task) => (
                      <TaskStatusItem key={task.id} task={task} />
                    ))}

                    {/* Recent Reports */}
                    {loadingReports ? (
                      <div className="space-y-2">
                        <Skeleton className="h-16 w-full" />
                      </div>
                    ) : (
                      reports.map((report) => (
                        <div
                          key={report.id}
                          className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                        >
                          <FileText className="h-4 w-4 mt-1 text-muted-foreground" />
                          <div className="flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-medium line-clamp-1">{report.name}</p>
                              <Badge variant="outline" className="text-xs">
                                {report.type}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>{formatRelativeDate(report.date)}</span>
                              {report.adIds && report.adIds.length > 0 && (
                                <>
                                  <span>•</span>
                                  <span>{report.adIds.length} ads</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="scan-info">
            <AccordionTrigger>Analysis Type Info</AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div>
                  <p className="font-medium text-foreground mb-1">Bulk Analysis</p>
                  <p>
                    Analyze multiple ads together to identify patterns, themes, and strategic
                    evolution. Apply filters to focus on specific segments.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Component Analysis</p>
                  <p>
                    Deep dive into specific creative aspects like hooks, CTAs, messaging, or social
                    proof. Select ads and aspect to analyze.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">Landing Page Analysis</p>
                  <p>
                    Analyze landing page alignment with ad creative. Evaluates message cohesion,
                    value proposition, and conversion optimization.
                  </p>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}
