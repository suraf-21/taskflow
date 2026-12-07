import React from 'react';
import { cn } from '@/lib/utils';
import { TaskPriority, TaskStatus } from '@/types';

export function Badge({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>): React.JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }): React.JSX.Element {
  const styles: Record<TaskStatus, string> = {
    TODO: 'bg-slate-100 text-slate-700 border-slate-200',
    IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
    DONE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  const labels: Record<TaskStatus, string> = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    DONE: 'Done',
  };

  return <Badge className={styles[status]}>{labels[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }): React.JSX.Element {
  const styles: Record<TaskPriority, string> = {
    LOW: 'bg-slate-50 text-slate-600 border-slate-200',
    MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
    HIGH: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  const labels: Record<TaskPriority, string> = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
  };

  return <Badge className={styles[priority]}>{labels[priority]}</Badge>;
}