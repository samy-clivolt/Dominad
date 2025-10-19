'use client';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AnalysisTask } from '@/lib/dashboard/types';
import { formatRelativeDate, getStatusColor } from '@/lib/dashboard/utils';
import { Clock, Loader2, CheckCircle2, XCircle } from 'lucide-react';

interface TaskStatusItemProps {
  task: AnalysisTask;
}

export function TaskStatusItem({ task }: TaskStatusItemProps) {
  const getTaskIcon = () => {
    switch (task.status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-gray-500" />;
      case 'running':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getTaskTypeLabel = (type: string) => {
    switch (type) {
      case 'full-scan':
        return 'Full Scan';
      case 'keyword-analysis':
        return 'Keyword Analysis';
      case 'creative-analysis':
        return 'Creative Analysis';
      case 'strategy-review':
        return 'Strategy Review';
      default:
        return type;
    }
  };

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
      <div className="mt-1">{getTaskIcon()}</div>
      <div className="flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-sm">{getTaskTypeLabel(task.type)}</span>
          <Badge className={getStatusColor(task.status)}>
            {task.status}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Started {formatRelativeDate(task.startDate)}
        </p>
        {task.status === 'running' && (
          <div className="space-y-1">
            <Progress value={task.progress} className="h-1" />
            <p className="text-xs text-muted-foreground">{task.progress}% complete</p>
          </div>
        )}
        {task.status === 'completed' && task.results && (
          <p className="text-xs text-muted-foreground line-clamp-2">{task.results}</p>
        )}
        {task.status === 'failed' && task.errorMessage && (
          <p className="text-xs text-red-600">{task.errorMessage}</p>
        )}
      </div>
    </div>
  );
}
