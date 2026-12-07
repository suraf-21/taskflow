import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/LoadingSkeleton';
import { KanbanBoard } from '@/components/tasks/KanbanBoard';
import { TaskFormModal, TaskFormValues } from '@/components/tasks/TaskFormModal';
import { Button } from '@/components/ui/Button';
import { extractApiErrorMessage } from '@/lib/api';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { TaskStatus } from '@/types';

interface KanbanPageProps {
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export function KanbanPage({ onNotify }: KanbanPageProps): React.JSX.Element {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'kanban'],
    queryFn: () => taskService.list({ page: 1, limit: 100 }),
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', 'all-for-select'],
    queryFn: () => projectService.list({ page: 1, limit: 50 }),
  });

  const invalidateAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['tasks'] }),
      qc.invalidateQueries({ queryKey: ['projects'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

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
      await invalidateAll();
      setModalOpen(false);
      onNotify?.('success', 'Task created');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to create task'));
    },
  });

  const moveTaskMutation = useMutation({
    mutationFn: ({ taskId, nextStatus }: { taskId: string; nextStatus: TaskStatus }) =>
      taskService.update(taskId, { status: nextStatus }),
    onMutate: ({ taskId }) => {
      setUpdatingTaskId(taskId);
    },
    onSuccess: async () => {
      await invalidateAll();
      onNotify?.('success', 'Task status updated');
    },
    onError: (err) => {
      onNotify?.('error', extractApiErrorMessage(err, 'Failed to move task'));
    },
    onSettled: () => {
      setUpdatingTaskId(null);
    },
  });

  const tasks = tasksQuery.data?.tasks ?? [];
  const projects = projectsQuery.data?.projects ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Kanban Board</h2>
          <p className="text-sm text-slate-500">
            Drag cards between columns or use the status selector to update progress.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      {tasksQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3"
        >
          <span>{extractApiErrorMessage(tasksQuery.error, 'Could not load board tasks')}</span>
          <Button variant="outline" size="sm" onClick={() => void tasksQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      {tasksQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-80 w-full" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks on your board"
          description="Create a task to place it on the To Do, In Progress, or Done column."
          actionLabel="Add Task"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <KanbanBoard
          tasks={tasks}
          isUpdatingTaskId={updatingTaskId}
          onMoveTask={(taskId, nextStatus) => {
            moveTaskMutation.mutate({ taskId, nextStatus });
          }}
        />
      )}

      <TaskFormModal
        open={modalOpen}
        projects={projects}
        isSubmitting={createTaskMutation.isPending}
        onClose={() => setModalOpen(false)}
        onSubmit={(values) => {
          createTaskMutation.mutate(values);
        }}
      />
    </div>
  );
}