import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  Plus,
} from 'lucide-react';
import { CompletionBar } from '@/components/dashboard/CompletionBar';
import { StatCard } from '@/components/dashboard/StatCard';
import { EmptyState } from '@/components/common/EmptyState';
import { StatsGridSkeleton } from '@/components/common/LoadingSkeleton';
import { TaskFormModal, TaskFormValues } from '@/components/tasks/TaskFormModal';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { extractApiErrorMessage } from '@/lib/api';
import { formatDate, isTaskOverdue } from '@/lib/utils';
import { dashboardService } from '@/services/dashboard.service';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';

interface DashboardPageProps {
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export function DashboardPage({ onNotify }: DashboardPageProps): React.JSX.Element {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  const statsQuery = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: dashboardService.getStats,
  });

  const recentProjectsQuery = useQuery({
    queryKey: ['dashboard', 'recent-projects'],
    queryFn: () => dashboardService.getRecentProjects(5),
  });

  const upcomingTasksQuery = useQuery({
    queryKey: ['dashboard', 'upcoming-tasks'],
    queryFn: () => dashboardService.getUpcomingTasks(5),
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
        projectId: values.projectId,
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['dashboard'] }),
        qc.invalidateQueries({ queryKey: ['tasks'] }),
        qc.invalidateQueries({ queryKey: ['projects'] }),
      ]);
      setQuickTaskOpen(false);
      onNotify?.('success', 'Task created');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to create task'));
    },
  });

  const isLoading =
    statsQuery.isLoading || recentProjectsQuery.isLoading || upcomingTasksQuery.isLoading;

  const hasError =
    statsQuery.isError || recentProjectsQuery.isError || upcomingTasksQuery.isError;

  const stats = statsQuery.data;
  const recentProjects = recentProjectsQuery.data ?? [];
  const upcomingTasks = upcomingTasksQuery.data ?? [];
  const allProjects = allProjectsQuery.data?.projects ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Welcome{user?.name ? `, ${user.name}` : ''}
          </h2>
          <p className="text-sm text-slate-500">
            Track project milestones, active tasks, and upcoming deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/projects">
            <Button variant="outline" size="sm">
              Manage Projects
            </Button>
          </Link>
          <Button size="sm" onClick={() => setQuickTaskOpen(true)}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {hasError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3"
        >
          <span>Failed to load dashboard data from the server.</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void statsQuery.refetch();
              void recentProjectsQuery.refetch();
              void upcomingTasksQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <StatsGridSkeleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Projects"
            value={stats?.totalProjects ?? 0}
            subtitle="Active workspaces"
            icon={<FolderKanban className="h-5 w-5" />}
          />
          <StatCard
            label="Total Tasks"
            value={stats?.totalTasks ?? 0}
            subtitle={`${stats?.pendingTasks ?? 0} pending · ${stats?.inProgressTasks ?? 0} in progress`}
            icon={<ListTodo className="h-5 w-5" />}
            accentClassName="bg-blue-50 text-blue-600"
          />
          <StatCard
            label="Completed Tasks"
            value={stats?.completedTasks ?? 0}
            subtitle="Marked as Done"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accentClassName="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            label="Overdue Tasks"
            value={stats?.overdueTasks ?? 0}
            subtitle="Past due date and not Done"
            icon={<AlertCircle className="h-5 w-5" />}
            accentClassName="bg-rose-50 text-rose-600"
          />
        </div>
      )}

      <CompletionBar
        completedTasks={stats?.completedTasks ?? 0}
        totalTasks={stats?.totalTasks ?? 0}
        completionPercentage={stats?.completionPercentage ?? 0}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent Projects</h3>
            <Link to="/projects" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentProjects.length === 0 ? (
              <EmptyState
                title="No recent projects"
                description="Create your first project to organize tasks and track progress."
                actionLabel="Go to Projects"
                onAction={() => navigate('/projects')}
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentProjects.map((project) => (
                  <li key={project.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        to={`/projects/${project.id}`}
                        className="flex items-center gap-2.5 min-w-0 font-medium text-sm text-slate-900 hover:text-brand-600"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: project.color || '#2563EB' }}
                        />
                        <span className="truncate">{project.name}</span>
                      </Link>
                      <span className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                        {project.completionPercentage}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 pl-5">
                      {project.completedTasks} of {project.totalTasks} tasks completed
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Upcoming Deadlines</h3>
            <Link to="/tasks" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              All tasks
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingTasks.length === 0 ? (
              <EmptyState
                title="No upcoming deadlines"
                description="Tasks with due dates that are not yet completed will appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {upcomingTasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  return (
                    <li key={task.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-slate-900 break-words">
                          {task.title}
                        </span>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">{task.project.name}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={task.status} />
                          <span
                            className={
                              overdue ? 'text-red-600 font-medium' : 'text-slate-500'
                            }
                          >
                            {formatDate(task.dueDate)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <TaskFormModal
        open={quickTaskOpen}
        projects={allProjects}
        isSubmitting={createTaskMutation.isPending}
        onClose={() => setQuickTaskOpen(false)}
        onSubmit={(values) => {
          createTaskMutation.mutate(values);
        }}
      />
    </div>
  );
}