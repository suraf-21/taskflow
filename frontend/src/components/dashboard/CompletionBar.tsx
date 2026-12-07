import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';

interface CompletionBarProps {
  completedTasks: number;
  totalTasks: number;
  completionPercentage: number;
}

export function CompletionBar({
  completedTasks,
  totalTasks,
  completionPercentage,
}: CompletionBarProps): React.JSX.Element {
  const clamped = Math.max(0, Math.min(100, completionPercentage));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Overall Task Completion</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {completedTasks} of {totalTasks} tasks completed
          </p>
        </div>
        <span className="text-lg font-bold text-brand-600 tabular-nums">{clamped}%</span>
      </CardHeader>
      <CardContent>
        <div
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-300"
            style={{ width: `${clamped}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}