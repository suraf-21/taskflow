import React, { useState } from 'react';
import { Calendar, GripVertical } from 'lucide-react';
import { PriorityBadge } from '@/components/ui/Badge';
import { cn, formatDate, isTaskOverdue } from '@/lib/utils';
import { TaskItem, TaskStatus } from '@/types';

interface KanbanBoardProps {
  tasks: TaskItem[];
  isUpdatingTaskId?: string | null;
  onMoveTask: (taskId: string, nextStatus: TaskStatus) => void;
  onSelectTask?: (task: TaskItem) => void;
}

const COLUMNS: { status: TaskStatus; title: string }[] = [
  { status: 'TODO', title: 'To Do' },
  { status: 'IN_PROGRESS', title: 'In Progress' },
  { status: 'DONE', title: 'Done' },
];

export function KanbanBoard({
  tasks,
  isUpdatingTaskId = null,
  onMoveTask,
  onSelectTask,
}: KanbanBoardProps): React.JSX.Element {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const handleDropOnColumn = (targetStatus: TaskStatus) => {
    const taskId = draggedTaskId;
    setDraggedTaskId(null);
    setDragOverColumn(null);
    if (!taskId) return;
    const task = tasks.find((item) => item.id === taskId);
    if (task && task.status !== targetStatus) {
      onMoveTask(taskId, targetStatus);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.status);
        const isOver = dragOverColumn === col.status;

        return (
          <section
            key={col.status}
            aria-label={`${col.title} column`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverColumn !== col.status) setDragOverColumn(col.status);
            }}
            onDragLeave={() => {
              if (dragOverColumn === col.status) setDragOverColumn(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              handleDropOnColumn(col.status);
            }}
            className={cn(
              'rounded-xl border bg-slate-100/80 p-3.5 min-h-[360px] transition-colors',
              isOver ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200'
            )}
          >
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-sm font-semibold text-slate-800">{col.title}</h2>
              <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                {colTasks.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {colTasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-white/60 py-8 px-4 text-center text-xs text-slate-500">
                  No tasks in {col.title}
                </div>
              ) : (
                colTasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  const busy = isUpdatingTaskId === task.id;

                  return (
                    <article
                      key={task.id}
                      draggable={!busy}
                      onDragStart={() => setDraggedTaskId(task.id)}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverColumn(null);
                      }}
                      className={cn(
                        'rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5',
                        busy ? 'opacity-60' : 'cursor-grab active:cursor-grabbing'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <GripVertical
                            className="h-4 w-4 text-slate-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            onClick={() => onSelectTask?.(task)}
                            className="text-left text-sm font-medium text-slate-900 hover:text-brand-600 break-words"
                          >
                            {task.title}
                          </button>
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>

                      {task.description ? (
                        <p className="text-xs text-slate-500 line-clamp-2 pl-6">
                          {task.description}
                        </p>
                      ) : null}

                      <div className="flex items-center justify-between gap-2 pt-1 pl-6 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-600 truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: task.project.color || '#2563EB' }}
                          />
                          <span className="truncate">{task.project.name}</span>
                        </span>

                        {task.dueDate ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 shrink-0',
                              overdue ? 'text-red-600 font-medium' : 'text-slate-500'
                            )}
                          >
                            <Calendar className="h-3 w-3" />
                            {formatDate(task.dueDate)}
                          </span>
                        ) : null}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 pl-6">
                        <label
                          htmlFor={`status-select-${task.id}`}
                          className="text-[11px] text-slate-500"
                        >
                          Move to:
                        </label>
                        <select
                          id={`status-select-${task.id}`}
                          aria-label={`Move ${task.title} to column`}
                          disabled={busy}
                          value={task.status}
                          onChange={(e) => onMoveTask(task.id, e.target.value as TaskStatus)}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="DONE">Done</option>
                        </select>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}