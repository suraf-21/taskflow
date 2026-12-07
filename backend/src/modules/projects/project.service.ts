import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { PaginationMeta } from '../../utils/response';
import { CreateProjectInput, ListProjectsQuery, UpdateProjectInput } from './project.schema';

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
}

function buildProjectSummary(project: {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  tasks: { status: string }[];
}): ProjectSummary {
  const totalTasks = project.tasks.length;
  const completedTasks = project.tasks.filter((task) => task.status === 'DONE').length;
  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    color: project.color,
    userId: project.userId,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    totalTasks,
    completedTasks,
    completionPercentage,
  };
}

async function getOwnedProjectOrThrow(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      tasks: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!project) {
    throw ApiError.notFound('Project not found', 'PROJECT_NOT_FOUND');
  }

  if (project.userId !== userId) {
    throw ApiError.forbidden('You do not have permission to access this project', 'FORBIDDEN_PROJECT');
  }

  return project;
}

export async function createProject(userId: string, input: CreateProjectInput): Promise<ProjectSummary> {
  const created = await prisma.project.create({
    data: {
      name: input.name,
      description: input.description ?? null,
      color: input.color ?? '#2563EB',
      userId,
    },
    include: {
      tasks: {
        select: { status: true },
      },
    },
  });

  return buildProjectSummary(created);
}

export async function listProjects(
  userId: string,
  query: ListProjectsQuery
): Promise<{ projects: ProjectSummary[]; meta: PaginationMeta }> {
  const where: Prisma.ProjectWhereInput = {
    userId,
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [total, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        tasks: {
          select: { status: true },
        },
      },
    }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    projects: projects.map(buildProjectSummary),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getProjectById(projectId: string, userId: string) {
  const project = await getOwnedProjectOrThrow(projectId, userId);
  const summary = buildProjectSummary(project);

  return {
    ...summary,
    tasks: project.tasks,
  };
}

export async function updateProject(
  projectId: string,
  userId: string,
  input: UpdateProjectInput
): Promise<ProjectSummary> {
  await getOwnedProjectOrThrow(projectId, userId);

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    },
    include: {
      tasks: {
        select: { status: true },
      },
    },
  });

  return buildProjectSummary(updated);
}

export async function deleteProject(
  projectId: string,
  userId: string
): Promise<{ deletedId: string }> {
  await getOwnedProjectOrThrow(projectId, userId);

  await prisma.project.delete({
    where: { id: projectId },
  });

  return { deletedId: projectId };
}