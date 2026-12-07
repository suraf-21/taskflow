import React from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  accentClassName?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  accentClassName = 'bg-brand-50 text-brand-600',
}: StatCardProps): React.JSX.Element {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
          {subtitle ? <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p> : null}
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            accentClassName
          )}
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}