import { TaskPriority, TaskStatus } from '@prisma/client';
import { prisma } from '../../config/database';

export interface DashboardStats {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  completionPercentage: number;
  byStatus: {
    TODO: number;
    IN_PROGRESS: number;
    DONE: number;
  };
}

export interface RecentProjectItem {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  createdAt: Date;
  updatedAt: Date;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
}

export interface UpcomingTaskItem {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  projectId: string;
  project: {
    id: string;
    name: string;
    color: string | null;
  };
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const now = new Date();

  const [totalProjects, tasks] = await Promise.all([
    prisma.project.count({
      where: { userId },
    }),
    prisma.task.findMany({
      where: {
        project: { userId },
      },
      select: {
        status: true,
        dueDate: true,
      },
    }),
  ]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
  const pendingTasks = tasks.filter((t) => t.status === 'TODO').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'DONE' && t.dueDate !== null && t.dueDate < now
  ).length;

  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalProjects,
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    completionPercentage,
    byStatus: {
      TODO: pendingTasks,
      IN_PROGRESS: inProgressTasks,
      DONE: completedTasks,
    },
  };
}

export async function getRecentProjects(
  userId: string,
  limit = 5
): Promise<RecentProjectItem[]> {
  const projects = await prisma.project.findMany({
    where: { userId },
    take: limit,
    orderBy: { updatedAt: 'desc' },
    include: {
      tasks: {
        select: { status: true },
      },
    },
  });

  return projects.map((project) => {
    const totalTasks = project.tasks.length;
    const completedTasks = project.tasks.filter((task) => task.status === 'DONE').length;
    const completionPercentage =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    return {
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      totalTasks,
      completedTasks,
      completionPercentage,
    };
  });
}

export async function getUpcomingTasks(
  userId: string,
  limit = 5
): Promise<UpcomingTaskItem[]> {
  return prisma.task.findMany({
    where: {
      project: { userId },
      status: { not: 'DONE' },
      dueDate: { not: null },
    },
    take: limit,
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      dueDate: true,
      projectId: true,
      project: {
        select: {
          id: true,
          name: true,
          color: true,
        },
      },
    },
  });
}