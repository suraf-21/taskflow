import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { TaskFormModal, TaskFormValues } from '@/components/tasks/TaskFormModal';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { extractApiErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { TaskItem } from '@/types';

interface ProjectDetailsPageProps {
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export function ProjectDetailsPage({ onNotify }: ProjectDetailsPageProps): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const projectQuery = useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: () => projectService.getById(id!),
    enabled: Boolean(id),
  });

  const allProjectsQuery = useQuery({
    queryKey: ['projects', 'all-for-select'],
    queryFn: () => projectService.list({ page: 1, limit: 50 }),
  });

  const createTaskMutation = useMutation({
    mutationFn: (values: TaskFormValues) =>
      taskService.create({
        title: values.title,
        description: values.description ? values.description : null,
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
        projectId: values.projectId || id!,
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['projects', 'detail', id] }),
        qc.invalidateQueries({ queryKey: ['projects'] }),
        qc.invalidateQueries({ queryKey: ['tasks'] }),
        qc.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      setTaskModalOpen(false);
      onNotify?.('success', 'Task added to project');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to create task'));
    },
  });

  if (projectQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <EmptyState
          title="Project not found"
          description={
            projectQuery.isError
              ? extractApiErrorMessage(projectQuery.error, 'Unable to load project details.')
              : 'This project may have been removed or is not available.'
          }
        />
      </div>
    );
  }

  const project = projectQuery.data;
  const allProjects = allProjectsQuery.data?.projects ?? [project];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Link>
          <div className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 rounded-full"
              style={{ backgroundColor: project.color || '#2563EB' }}
            />
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{project.name}</h2>
          </div>
          <p className="text-sm text-slate-600">
            {project.description || 'No description provided.'}
          </p>
        </div>

        <Button onClick={() => setTaskModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <span className="text-sm font-semibold text-slate-900">Project Progress</span>
          <span className="text-sm font-bold text-brand-600 tabular-nums">
            {project.completionPercentage}% ({project.completedTasks}/{project.totalTasks} done)
          </span>
        </CardHeader>
        <CardContent>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-300"
              style={{ width: `${project.completionPercentage}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-slate-900">Project Tasks</h3>
        </CardHeader>
        <CardContent>
          {project.tasks.length === 0 ? (
            <EmptyState
              title="No tasks in this project yet"
              description="Create a task to start tracking progress for this project."
              actionLabel="Add Task"
              onAction={() => setTaskModalOpen(true)}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {project.tasks.map((t) => {
                const fullTask: TaskItem = {
                  ...t,
                  project: {
                    id: project.id,
                    name: project.name,
                    color: project.color,
                  },
                };
                return (
                  <div
                    key={fullTask.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {fullTask.title}
                      </p>
                      {fullTask.description ? (
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {fullTask.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <PriorityBadge priority={fullTask.priority} />
                      <StatusBadge status={fullTask.status} />
                      <span className="text-xs text-slate-500">
                        {formatDate(fullTask.dueDate)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <TaskFormModal
        open={taskModalOpen}
        projects={allProjects}
        defaultProjectId={project.id}
        isSubmitting={createTaskMutation.isPending}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={(values) => {
          createTaskMutation.mutate(values);
        }}
      />
    </div>
  );
}