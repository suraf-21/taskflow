import { apiClient } from '@/lib/api';
import { ApiSuccessResponse, DashboardStats, ProjectSummary, TaskItem } from '@/types';

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ stats: DashboardStats }>>(
      '/dashboard/stats'
    );
    return data.data.stats;
  },

  async getRecentProjects(limit = 5): Promise<ProjectSummary[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ projects: ProjectSummary[] }>>(
      '/dashboard/recent-projects',
      { params: { limit } }
    );
    return data.data.projects;
  },

  async getUpcomingTasks(limit = 5): Promise<TaskItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ tasks: TaskItem[] }>>(
      '/dashboard/upcoming-tasks',
      { params: { limit } }
    );
    return data.data.tasks;
  },
};