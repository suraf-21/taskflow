import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { formatDate } from '@/lib/utils';
import { ProjectSummary } from '@/types';

interface ProjectCardProps {
  project: ProjectSummary;
  onEdit: (project: ProjectSummary) => void;
  onDelete: (project: ProjectSummary) => void;
}

export function ProjectCard({
  project,
  onEdit,
  onDelete,
}: ProjectCardProps): React.JSX.Element {
  const accent = project.color || '#2563EB';

  return (
    <Card className="flex flex-col justify-between hover:border-slate-300 transition-colors">
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: accent }}
              aria-hidden="true"
            />
            <Link
              to={`/projects/${project.id}`}
              className="text-base font-semibold text-slate-900 hover:text-brand-600 truncate"
            >
              {project.name}
            </Link>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit ${project.name}`}
              onClick={() => onEdit(project)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Delete ${project.name}`}
              onClick={() => onDelete(project)}
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 min-h-[2.5rem]">
          {project.description || 'No description provided.'}
        </p>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              {project.completedTasks}/{project.totalTasks} tasks done
            </span>
            <span className="font-semibold tabular-nums">{project.completionPercentage}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(0, Math.min(100, project.completionPercentage))}%`,
                backgroundColor: accent,
              }}
            />
          </div>
        </div>
      </CardContent>

      <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 rounded-b-xl flex items-center justify-between text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          Updated {formatDate(project.updatedAt)}
        </span>
        <Link
          to={`/projects/${project.id}`}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          Open project
        </Link>
      </div>
    </Card>
  );
}