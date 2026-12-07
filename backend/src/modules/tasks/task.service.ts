import { Prisma, TaskPriority, TaskStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { PaginationMeta } from '../../utils/response';
import { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './task.schema';

export interface TaskWithProject {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  projectId: string;
  createdAt: Date;
  updatedAt: Date;
  project: {
    id: string;
    name: string;
    color: string | null;
  };
}

const taskWithProjectSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  projectId: true,
  createdAt: true,
  updatedAt: true,
  project: {
    select: {
      id: true,
      name: true,
      color: true,
    },
  },
} as const;

async function assertProjectOwnedByUser(projectId: string, userId: string): Promise<void> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, userId: true },
  });

  if (!project) {
    throw ApiError.notFound('Target project not found', 'PROJECT_NOT_FOUND');
  }

  if (project.userId !== userId) {
    throw ApiError.forbidden(
      'You do not have permission to assign tasks to this project',
      'FORBIDDEN_PROJECT'
    );
  }
}

async function getOwnedTaskOrThrow(taskId: string, userId: string): Promise<TaskWithProject> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      ...taskWithProjectSelect,
      project: {
        select: {
          id: true,
          name: true,
          color: true,
          userId: true,
        },
      },
    },
  });

  if (!task) {
    throw ApiError.notFound('Task not found', 'TASK_NOT_FOUND');
  }

  if (task.project.userId !== userId) {
    throw ApiError.forbidden('You do not have permission to access this task', 'FORBIDDEN_TASK');
  }

  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    projectId: task.projectId,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    project: {
      id: task.project.id,
      name: task.project.name,
      color: task.project.color,
    },
  };
}

function parseDueDate(value: string | null | undefined): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return new Date(value);
}

export async function createTask(userId: string, input: CreateTaskInput): Promise<TaskWithProject> {
  await assertProjectOwnedByUser(input.projectId, userId);

  const parsedDueDate = parseDueDate(input.dueDate);

  return prisma.task.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      priority: input.priority,
      dueDate: parsedDueDate ?? null,
      projectId: input.projectId,
    },
    select: taskWithProjectSelect,
  });
}

export async function listTasks(
  userId: string,
  query: ListTasksQuery
): Promise<{ tasks: TaskWithProject[]; meta: PaginationMeta }> {
  if (query.projectId) {
    await assertProjectOwnedByUser(query.projectId, userId);
  }

  const dueDateFilter: Prisma.DateTimeNullableFilter = {};
  if (query.dueBefore) {
    dueDateFilter.lte = new Date(query.dueBefore);
  }
  if (query.dueAfter) {
    dueDateFilter.gte = new Date(query.dueAfter);
  }

  const where: Prisma.TaskWhereInput = {
    project: {
      userId,
    },
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(query.dueBefore || query.dueAfter ? { dueDate: dueDateFilter } : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [total, tasks] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
      select: taskWithProjectSelect,
    }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    tasks,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getTaskById(taskId: string, userId: string): Promise<TaskWithProject> {
  return getOwnedTaskOrThrow(taskId, userId);
}

export async function updateTask(
  taskId: string,
  userId: string,
  input: UpdateTaskInput
): Promise<TaskWithProject> {
  await getOwnedTaskOrThrow(taskId, userId);

  if (input.projectId) {
    await assertProjectOwnedByUser(input.projectId, userId);
  }

  const parsedDueDate = parseDueDate(input.dueDate);

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(parsedDueDate !== undefined ? { dueDate: parsedDueDate } : {}),
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
    },
    select: taskWithProjectSelect,
  });
}

export async function deleteTask(taskId: string, userId: string): Promise<{ deletedId: string }> {
  await getOwnedTaskOrThrow(taskId, userId);

  await prisma.task.delete({
    where: { id: taskId },
  });

  return { deletedId: taskId };
}