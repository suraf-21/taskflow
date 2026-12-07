import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess } from '../../utils/response';
import {
  getDashboardStats,
  getRecentProjects,
  getUpcomingTasks,
} from './dashboard.service';

export const dashboardLimitQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(25).default(5),
});

export async function getDashboardStatsController(
  req: Request,
  res: Response
): Promise<Response> {
  const stats = await getDashboardStats(req.user!.userId);
  return sendSuccess(res, { stats }, 200);
}

export async function getRecentProjectsController(
  req: Request,
  res: Response
): Promise<Response> {
  const { limit } = req.query as unknown as z.infer<typeof dashboardLimitQuerySchema>;
  const projects = await getRecentProjects(req.user!.userId, limit);
  return sendSuccess(res, { projects }, 200);
}

export async function getUpcomingTasksController(
  req: Request,
  res: Response
): Promise<Response> {
  const { limit } = req.query as unknown as z.infer<typeof dashboardLimitQuerySchema>;
  const tasks = await getUpcomingTasks(req.user!.userId, limit);
  return sendSuccess(res, { tasks }, 200);
}