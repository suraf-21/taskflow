import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { TaskFilterBar } from '@/components/tasks/TaskFilterBar';
import { TaskFormModal, TaskFormValues } from '@/components/tasks/TaskFormModal';
import { PriorityBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { extractApiErrorMessage } from '@/lib/api';
import { formatDate, isTaskOverdue } from '@/lib/utils';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { TaskFilters, TaskItem, TaskStatus } from '@/types';

const INITIAL_FILTERS: TaskFilters = {
  search: '',
  status: '',
  priority: '',
  projectId: undefined,
  dueBefore: undefined,
  page: 1,
  limit: 20,
};

interface TasksPageProps {
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export function TasksPage({ onNotify }: TasksPageProps): React.JSX.Element {
  const qc = useQueryClient();
  const [filters, setFilters] = useState<TaskFilters>(INITIAL_FILTERS);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskItem | null>(null);

  const projectsQuery = useQuery({
    queryKey: ['projects', 'all-for-select'],
    queryFn: () => projectService.list({ page: 1, limit: 50 }),
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => taskService.list(filters),
  });

  const invalidateTaskQueries = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['tasks'] }),
      qc.invalidateQueries({ queryKey: ['projects'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const createMutation = useMutation({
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
      await invalidateTaskQueries();
      setModalOpen(false);
      onNotify?.('success', 'Task created');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to create task'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      taskId,
      values,
    }: {
      taskId: string;
      values: Partial<TaskFormValues> & { status?: TaskStatus };
    }) =>
      taskService.update(taskId, {
        ...(values.title !== undefined ? { title: values.title } : {}),
        ...(values.description !== undefined
          ? { description: values.description ? values.description : null }
          : {}),
        ...(values.status !== undefined ? { status: values.status } : {}),
        ...(values.priority !== undefined ? { priority: values.priority } : {}),
        ...(values.dueDate !== undefined
          ? { dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null }
          : {}),
        ...(values.projectId !== undefined ? { projectId: values.projectId } : {}),
      }),
    onSuccess: async () => {
      await invalidateTaskQueries();
      setModalOpen(false);
      setEditingTask(null);
      onNotify?.('success', 'Task updated');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to update task'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: string) => taskService.remove(taskId),
    onSuccess: async () => {
      await invalidateTaskQueries();
      setDeletingTask(null);
      onNotify?.('success', 'Task deleted');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to delete task'));
    },
  });

  const tasks = tasksQuery.data?.tasks ?? [];
  const meta = tasksQuery.data?.meta;
  const projects = projectsQuery.data?.projects ?? [];
  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const handleFormSubmit = (values: TaskFormValues) => {
    if (editingTask) {
      updateMutation.mutate({ taskId: editingTask.id, values });
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Tasks</h2>
          <p className="text-sm text-slate-500">
            Search, filter, update status, and manage tasks across your projects.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Task
        </Button>
      </div>

      <TaskFilterBar
        filters={filters}
        projects={projects}
        onChange={(next) => setFilters(next)}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {tasksQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3"
        >
          <span>{extractApiErrorMessage(tasksQuery.error, 'Could not load tasks')}</span>
          <Button variant="outline" size="sm" onClick={() => void tasksQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      {tasksQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-16 w-full" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Create a task or clear your active search and filter criteria."
          actionLabel="Create Task"
          onAction={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 uppercase">
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  return (
                    <tr key={task.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 align-top max-w-xs">
                        <p className="font-medium text-slate-900 break-words">{task.title}</p>
                        {task.description ? (
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {task.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: task.project.color || '#2563EB' }}
                          />
                          {task.project.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            updateMutation.mutate({
                              taskId: task.id,
                              values: { status: e.target.value as TaskStatus },
                            })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-brand-500 focus:outline-none"
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="DONE">Done</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td
                        className={`py-3.5 px-4 align-top whitespace-nowrap text-xs ${
                          overdue ? 'text-red-600 font-medium' : 'text-slate-600'
                        }`}
                      >
                        {formatDate(task.dueDate)}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${task.title}`}
                            onClick={() => {
                              setEditingTask(task);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${task.title}`}
                            onClick={() => setDeletingTask(task)}
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {meta.page} of {meta.totalPages} ({meta.total} total tasks)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: meta.page - 1 }))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: meta.page + 1 }))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <TaskFormModal
        open={modalOpen}
        projects={projects}
        initialTask={editingTask}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete Task?"
        description={`Are you sure you want to delete "${deletingTask?.title ?? 'this task'}"?`}
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingTask) {
            deleteMutation.mutate(deletingTask.id);
          }
        }}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}